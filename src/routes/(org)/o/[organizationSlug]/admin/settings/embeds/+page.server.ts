import { parseOriginLines } from '$lib/embed/administration';
import { ConversationEmbedError } from '$lib/server/repositories/conversation-embeds';
import { createRequestOrganizationsContext } from '$lib/server/repositories/request-organizations';
import { fail, isHttpError, redirect, type RequestEvent } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

const contextFor = async (event: RequestEvent) => {
	const context = createRequestOrganizationsContext(event);
	const organization = await context.repository.findOrganizationBySlug(
		event.params.organizationSlug!
	);
	return organization ? { ...context, organization } : null;
};

const expectedDate = (value: FormDataEntryValue | null, nullable = false) => {
	if (nullable && !value) return null;
	const date = new Date(String(value ?? ''));
	return Number.isNaN(date.getTime()) ? undefined : date;
};

const actionFailure = (cause: unknown) => {
	if (cause instanceof ConversationEmbedError) return fail(cause.status, { error: cause.code });
	if (isHttpError(cause) && cause.status >= 400 && cause.status < 500)
		return fail(cause.status, { error: 'not-authorized' as const });
	throw cause;
};

export const load: PageServerLoad = async (event) => {
	const { organization } = await event.parent();
	const embeds = createRequestOrganizationsContext(event).embeds;
	const [policy, hosts] = await Promise.all([
		embeds.getPolicy(organization.id),
		embeds.listHosts(organization.id)
	]);
	return {
		policy: policy
			? {
					...policy,
					createdAt: policy.createdAt.toISOString(),
					updatedAt: policy.updatedAt.toISOString()
				}
			: null,
		hosts: hosts.map((host) => ({
			...host,
			createdAt: host.createdAt.toISOString(),
			updatedAt: host.updatedAt.toISOString()
		})),
		notice: event.url.searchParams.get('notice')
	};
};

export const actions: Actions = {
	updatePolicy: async (event) => {
		const context = await contextFor(event);
		if (!context) return fail(404, { error: 'organization-not-found' as const });
		const form = await event.request.formData();
		const mode = String(form.get('mode'));
		const expectedUpdatedAt = expectedDate(form.get('expectedUpdatedAt'), true);
		if (!['disabled', 'allowlist', 'anywhere'].includes(mode) || expectedUpdatedAt === undefined)
			return fail(400, { error: 'invalid-form' as const });
		try {
			await context.embeds.updatePolicy({
				organizationId: context.organization.id,
				mode: mode as 'disabled' | 'allowlist' | 'anywhere',
				originRules: parseOriginLines(form.get('originRules')),
				expectedUpdatedAt
			});
		} catch (cause) {
			return actionFailure(cause);
		}
		redirect(303, `${event.url.pathname}?notice=policy-saved`);
	},
	createHost: async (event) => {
		const context = await contextFor(event);
		if (!context) return fail(404, { error: 'organization-not-found' as const });
		const form = await event.request.formData();
		const identityMode = String(form.get('identityMode'));
		if (identityMode !== 'juno_anonymous' && identityMode !== 'host_provided')
			return fail(400, { error: 'invalid-form' as const });
		try {
			await context.embeds.createHost({
				organizationId: context.organization.id,
				name: String(form.get('name') ?? ''),
				identityMode,
				exactOrigins: parseOriginLines(form.get('exactOrigins'))
			});
		} catch (cause) {
			return actionFailure(cause);
		}
		redirect(303, `${event.url.pathname}?notice=host-created`);
	},
	updateHost: async (event) => {
		const context = await contextFor(event);
		if (!context) return fail(404, { error: 'organization-not-found' as const });
		const form = await event.request.formData();
		const expectedUpdatedAt = expectedDate(form.get('expectedUpdatedAt'));
		const status = String(form.get('status'));
		const identityMode = String(form.get('identityMode'));
		if (
			!expectedUpdatedAt ||
			!['active', 'disabled'].includes(status) ||
			!['juno_anonymous', 'host_provided'].includes(identityMode)
		)
			return fail(400, { error: 'invalid-form' as const });
		try {
			await context.embeds.updateHost({
				organizationId: context.organization.id,
				hostId: String(form.get('hostId') ?? ''),
				expectedUpdatedAt,
				name: String(form.get('name') ?? ''),
				status: status as 'active' | 'disabled',
				identityMode: identityMode as 'juno_anonymous' | 'host_provided',
				exactOrigins: parseOriginLines(form.get('exactOrigins'))
			});
		} catch (cause) {
			return actionFailure(cause);
		}
		redirect(303, `${event.url.pathname}?notice=host-saved`);
	},
	setHostStatus: async (event) => {
		const context = await contextFor(event);
		if (!context) return fail(404, { error: 'organization-not-found' as const });
		const form = await event.request.formData();
		const hostId = String(form.get('hostId') ?? '');
		const expectedUpdatedAt = expectedDate(form.get('expectedUpdatedAt'));
		const status = String(form.get('status'));
		if (!hostId || !expectedUpdatedAt || !['active', 'disabled'].includes(status))
			return fail(400, { error: 'invalid-form' as const });
		try {
			const host = await context.embeds.getHost(context.organization.id, hostId);
			await context.embeds.updateHost({
				organizationId: context.organization.id,
				hostId,
				expectedUpdatedAt,
				name: host.name,
				status: status as 'active' | 'disabled',
				identityMode: host.identityMode,
				exactOrigins: host.exactOrigins
			});
		} catch (cause) {
			return actionFailure(cause);
		}
		redirect(303, `${event.url.pathname}?notice=host-${status}`);
	}
};
