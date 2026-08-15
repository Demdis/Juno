import { and, desc, eq, inArray, ne } from 'drizzle-orm';
import type { Auth } from '$lib/server/auth';
import {
	controlAuditEvents,
	member,
	organization,
	organizationRegistrationRequests,
	user
} from '$lib/server/db/control/schema';
import type { ControlDb } from '$lib/server/db/control/client';
import { organizationState } from '$lib/server/db/organization/schema';
import type { OrganizationDb } from '$lib/server/db/organization/client';

type RegistrationAction = 'approve' | 'reject';

export class OrganizationRegistrationError extends Error {
	constructor(
		readonly code:
			| 'applicant_not_found'
			| 'anonymous_applicant'
			| 'invalid_name'
			| 'invalid_slug'
			| 'blocking_request_exists'
			| 'organization_exists'
			| 'request_not_found'
			| 'request_not_pending'
			| 'forbidden'
			| 'provisioning_failed',
		message: string
	) {
		super(message);
		this.name = 'OrganizationRegistrationError';
	}
}

export interface SubmitOrganizationRegistrationInput {
	applicantUserId: string;
	proposedName: string;
	proposedSlug: string;
	contactEmail: string;
	message?: string;
	logo?: string;
}

export interface ReviewOrganizationRegistrationInput {
	requestId: string;
	reviewerUserId: string;
	decisionNote?: string;
}

const getRequest = async (database: ControlDb, requestId: string) => {
	const [request] = await database
		.select()
		.from(organizationRegistrationRequests)
		.where(eq(organizationRegistrationRequests.id, requestId))
		.limit(1);

	if (!request) {
		throw new OrganizationRegistrationError('request_not_found', 'Registration request not found.');
	}

	return request;
};

const requirePlatformPermission = async (
	auth: Auth,
	reviewerUserId: string,
	action: RegistrationAction
) => {
	const result = await auth.api.userHasPermission({
		body: {
			userId: reviewerUserId,
			permissions: { organizationApplication: [action] }
		}
	});

	if (!result.success) {
		throw new OrganizationRegistrationError('forbidden', 'Platform permission required.');
	}
};

const parseRegistrationRequestId = (metadata: string | null) => {
	if (!metadata) return undefined;

	try {
		const value = JSON.parse(metadata) as { registrationRequestId?: unknown };
		return typeof value.registrationRequestId === 'string'
			? value.registrationRequestId
			: undefined;
	} catch {
		return undefined;
	}
};

const recordDecision = async (
	database: ControlDb,
	requestId: string,
	reviewerUserId: string,
	action: 'approved' | 'rejected',
	organizationId?: string
) => {
	await database
		.insert(controlAuditEvents)
		.values({
			id: `organization-registration-${action}:${requestId}`,
			organizationId,
			actorUserId: reviewerUserId,
			action: `organization.registration.${action}`,
			targetType: 'organization_registration_request',
			targetId: requestId
		})
		.onConflictDoNothing();
};

const ensureOwnerMembership = async (
	auth: Auth,
	database: ControlDb,
	organizationId: string,
	userId: string
) => {
	const [existingMember] = await database
		.select({ id: member.id, role: member.role })
		.from(member)
		.where(and(eq(member.organizationId, organizationId), eq(member.userId, userId)))
		.limit(1);

	if (existingMember) {
		if (existingMember.role !== 'owner') {
			await database.update(member).set({ role: 'owner' }).where(eq(member.id, existingMember.id));
		}
		return;
	}

	await auth.api.addMember({
		body: { organizationId, userId, role: 'owner' }
	});
};

export const listOrganizationRegistrationsForApplicant = (
	database: ControlDb,
	applicantUserId: string
) =>
	database
		.select({
			id: organizationRegistrationRequests.id,
			name: organizationRegistrationRequests.proposedName,
			slug: organizationRegistrationRequests.proposedSlug,
			logo: organizationRegistrationRequests.logo,
			status: organizationRegistrationRequests.status,
			createdAt: organizationRegistrationRequests.createdAt,
			decisionNote: organizationRegistrationRequests.decisionNote
		})
		.from(organizationRegistrationRequests)
		.where(eq(organizationRegistrationRequests.applicantUserId, applicantUserId))
		.orderBy(desc(organizationRegistrationRequests.createdAt));

export const getBlockingOrganizationRegistrationForApplicant = async (
	database: ControlDb,
	applicantUserId: string
) => {
	const [request] = await database
		.select({
			id: organizationRegistrationRequests.id,
			name: organizationRegistrationRequests.proposedName,
			status: organizationRegistrationRequests.status,
			createdAt: organizationRegistrationRequests.createdAt
		})
		.from(organizationRegistrationRequests)
		.where(
			and(
				eq(organizationRegistrationRequests.applicantUserId, applicantUserId),
				ne(organizationRegistrationRequests.status, 'approved')
			)
		)
		.orderBy(desc(organizationRegistrationRequests.createdAt))
		.limit(1);

	return request ?? null;
};

export const submitOrganizationRegistration = async (
	database: ControlDb,
	input: SubmitOrganizationRegistrationInput
) => {
	const proposedName = input.proposedName.trim();
	const proposedSlug = input.proposedSlug.trim().toLowerCase();
	const contactEmail = input.contactEmail.trim().toLowerCase();
	const logo = input.logo?.trim() || null;

	if (!proposedName) {
		throw new OrganizationRegistrationError('invalid_name', 'Organization name is required.');
	}
	if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(proposedSlug)) {
		throw new OrganizationRegistrationError(
			'invalid_slug',
			'Organization slug must contain lowercase letters, numbers, and single hyphens.'
		);
	}

	const [[applicant], [existingOrganization], blockingRequest] = await Promise.all([
		database
			.select({ id: user.id, isAnonymous: user.isAnonymous })
			.from(user)
			.where(eq(user.id, input.applicantUserId))
			.limit(1),
		database
			.select({ id: organization.id })
			.from(organization)
			.where(eq(organization.slug, proposedSlug))
			.limit(1),
		getBlockingOrganizationRegistrationForApplicant(database, input.applicantUserId)
	]);

	if (!applicant) {
		throw new OrganizationRegistrationError('applicant_not_found', 'Applicant not found.');
	}
	if (applicant.isAnonymous) {
		throw new OrganizationRegistrationError(
			'anonymous_applicant',
			'A permanent account is required to register an organization.'
		);
	}
	if (existingOrganization) {
		throw new OrganizationRegistrationError('organization_exists', 'Organization slug is in use.');
	}
	if (blockingRequest) {
		throw new OrganizationRegistrationError(
			'blocking_request_exists',
			'Your existing organization application must be approved before you can submit another.'
		);
	}

	try {
		const [request] = await database
			.insert(organizationRegistrationRequests)
			.values({
				id: crypto.randomUUID(),
				applicantUserId: input.applicantUserId,
				proposedName,
				proposedSlug,
				contactEmail,
				message: input.message?.trim() || null,
				logo
			})
			.returning();

		return request;
	} catch (cause) {
		const concurrentBlockingRequest = await getBlockingOrganizationRegistrationForApplicant(
			database,
			input.applicantUserId
		);
		if (concurrentBlockingRequest) {
			throw new OrganizationRegistrationError(
				'blocking_request_exists',
				'Your existing organization application must be approved before you can submit another.'
			);
		}
		throw cause;
	}
};

export const deleteOrganizationRegistrationForApplicant = async (
	database: ControlDb,
	requestId: string,
	applicantUserId: string
) => {
	const request = await getRequest(database, requestId);
	if (request.applicantUserId !== applicantUserId) {
		throw new OrganizationRegistrationError('forbidden', 'You cannot delete this application.');
	}
	if (!['pending', 'rejected', 'failed'].includes(request.status)) {
		throw new OrganizationRegistrationError(
			'request_not_pending',
			'This application can no longer be deleted.'
		);
	}

	await database
		.delete(organizationRegistrationRequests)
		.where(
			and(
				eq(organizationRegistrationRequests.id, request.id),
				eq(organizationRegistrationRequests.applicantUserId, applicantUserId),
				inArray(organizationRegistrationRequests.status, ['pending', 'rejected', 'failed'])
			)
		);
};

export const approveOrganizationRegistration = async (
	auth: Auth,
	controlDatabase: ControlDb,
	organizationDatabase: OrganizationDb,
	input: ReviewOrganizationRegistrationInput
) => {
	await requirePlatformPermission(auth, input.reviewerUserId, 'approve');
	let request = await getRequest(controlDatabase, input.requestId);

	if (request.status === 'rejected') {
		throw new OrganizationRegistrationError('request_not_pending', 'Request was rejected.');
	}
	if (request.status === 'approved' && request.organizationId) {
		await recordDecision(
			controlDatabase,
			request.id,
			request.reviewedByUserId ?? input.reviewerUserId,
			'approved',
			request.organizationId
		);
		return request.organizationId;
	}

	if (request.status !== 'provisioning') {
		await controlDatabase
			.update(organizationRegistrationRequests)
			.set({
				status: 'provisioning',
				reviewedByUserId: input.reviewerUserId,
				reviewedAt: new Date(),
				decisionNote: input.decisionNote?.trim() || null,
				lastErrorCode: null
			})
			.where(
				and(
					eq(organizationRegistrationRequests.id, request.id),
					inArray(organizationRegistrationRequests.status, ['pending', 'failed'])
				)
			);
		request = await getRequest(controlDatabase, request.id);
	}
	if (request.status !== 'provisioning') {
		throw new OrganizationRegistrationError(
			'request_not_pending',
			'Request is not available for provisioning.'
		);
	}

	try {
		let organizationId = request.organizationId;
		if (!organizationId) {
			const [existingOrganization] = await controlDatabase
				.select({ id: organization.id, metadata: organization.metadata })
				.from(organization)
				.where(eq(organization.slug, request.proposedSlug))
				.limit(1);

			if (existingOrganization) {
				if (parseRegistrationRequestId(existingOrganization.metadata) !== request.id) {
					throw new OrganizationRegistrationError(
						'organization_exists',
						'Organization slug is in use.'
					);
				}
				organizationId = existingOrganization.id;
			} else {
				const created = await auth.api.createOrganization({
					body: {
						name: request.proposedName,
						slug: request.proposedSlug,
						logo: request.logo ?? undefined,
						userId: request.applicantUserId,
						metadata: { registrationRequestId: request.id }
					}
				});
				organizationId = created.id;
			}

			await controlDatabase
				.update(organizationRegistrationRequests)
				.set({ organizationId })
				.where(eq(organizationRegistrationRequests.id, request.id));
		}

		await ensureOwnerMembership(auth, controlDatabase, organizationId, request.applicantUserId);

		await organizationDatabase
			.insert(organizationState)
			.values({ organizationId })
			.onConflictDoNothing();

		await controlDatabase
			.update(organizationRegistrationRequests)
			.set({ status: 'approved', lastErrorCode: null })
			.where(eq(organizationRegistrationRequests.id, request.id));

		await recordDecision(
			controlDatabase,
			request.id,
			request.reviewedByUserId ?? input.reviewerUserId,
			'approved',
			organizationId
		);

		return organizationId;
	} catch (error) {
		const code =
			error instanceof OrganizationRegistrationError ? error.code : 'provisioning_failed';

		await controlDatabase
			.update(organizationRegistrationRequests)
			.set({ status: 'failed', lastErrorCode: code })
			.where(
				and(
					eq(organizationRegistrationRequests.id, request.id),
					ne(organizationRegistrationRequests.status, 'approved')
				)
			);

		if (error instanceof OrganizationRegistrationError) throw error;
		throw new OrganizationRegistrationError(
			'provisioning_failed',
			'Organization provisioning failed.'
		);
	}
};

export const rejectOrganizationRegistration = async (
	auth: Auth,
	database: ControlDb,
	input: ReviewOrganizationRegistrationInput
) => {
	await requirePlatformPermission(auth, input.reviewerUserId, 'reject');
	const request = await getRequest(database, input.requestId);

	if (request.status === 'rejected') {
		await recordDecision(
			database,
			request.id,
			request.reviewedByUserId ?? input.reviewerUserId,
			'rejected'
		);
		return;
	}
	if (request.status !== 'pending') {
		throw new OrganizationRegistrationError('request_not_pending', 'Request is not pending.');
	}

	const [rejectedRequest] = await database
		.update(organizationRegistrationRequests)
		.set({
			status: 'rejected',
			reviewedByUserId: input.reviewerUserId,
			reviewedAt: new Date(),
			decisionNote: input.decisionNote?.trim() || null
		})
		.where(
			and(
				eq(organizationRegistrationRequests.id, request.id),
				eq(organizationRegistrationRequests.status, 'pending')
			)
		)
		.returning({ id: organizationRegistrationRequests.id });

	if (!rejectedRequest) {
		throw new OrganizationRegistrationError('request_not_pending', 'Request is not pending.');
	}

	await recordDecision(database, request.id, input.reviewerUserId, 'rejected');
};
