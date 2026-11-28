import {
	buildEmbedLoaderMarkup,
	parseOriginLines,
	summarizeEmbedOrigins
} from '$lib/embed/administration';
import { hasPlacementDomains, normalizePlacementOrigins } from '$lib/embed/placement-origins';
import { ConversationEmbedError } from '$lib/server/repositories/conversation-embeds';
import { createRequestOrganizationsContext } from '$lib/server/repositories/request-organizations';
import { fail, isHttpError, redirect, type RequestEvent } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

const resolveContext = async (event: RequestEvent) => {
	const context = createRequestOrganizationsContext(event);
	const organization = await context.repository.findOrganizationBySlug(
		event.params.organizationSlug!
	);
	if (!organization) return null;
	const conversation = await context.repository.findConversationBySlug(
		organization.id,
		event.params.conversationSlug!
	);
	return conversation ? { ...context, organization, conversation } : null;
};
const date = (value: FormDataEntryValue | null) => {
	const result = new Date(String(value ?? ''));
	return Number.isNaN(result.getTime()) ? null : result;
};
const nullable = (value: FormDataEntryValue | null) => String(value ?? '').trim() || null;
const actionFailure = (cause: unknown) => {
	if (cause instanceof ConversationEmbedError) return fail(cause.status, { error: cause.code });
	if (isHttpError(cause) && cause.status >= 400 && cause.status < 500)
		return fail(cause.status, { error: 'not-authorized' as const });
	throw cause;
};

export const load: PageServerLoad = async (event) => {
	const { organization, conversation } = await event.parent();
	const embeds = createRequestOrganizationsContext(event).embeds;
	const [configuration, placements] = await Promise.all([
		embeds.getDistributionConfiguration(organization.id, conversation.id),
		embeds.listPlacements(organization.id, conversation.id)
	]);
	const hostsById = new Map(configuration.hosts.map((host) => [host.id, host]));
	const policy = configuration.policy
		? { mode: configuration.policy.mode, originRules: configuration.policy.originRules }
		: null;
	return {
		policy,
		hosts: configuration.hosts.map((host) => ({
			...host,
			createdAt: host.createdAt.toISOString(),
			updatedAt: host.updatedAt.toISOString()
		})),
		sources: configuration.sources,
		placements: placements.map((placement) => {
			const host = placement.hostId ? (hostsById.get(placement.hostId) ?? null) : null;
			return {
				...placement,
				readOnly: !placement.sourceId || !hasPlacementDomains(placement.originRules),
				createdAt: placement.createdAt.toISOString(),
				updatedAt: placement.updatedAt.toISOString(),
				disabledAt: placement.disabledAt?.toISOString() ?? null,
				origins: summarizeEmbedOrigins({
					policy:
						placement.authorizationMode === 'conversation'
							? { mode: 'anywhere', originRules: [] }
							: policy,
					host: placement.authorizationMode === 'conversation' ? null : host,
					placementRules: placement.originRules
				}),
				markup: buildEmbedLoaderMarkup({
					baseUrl: event.url.origin,
					organizationSlug: organization.slug,
					conversationSlug: conversation.slug,
					locator: placement.locator
				})
			};
		}),
		notice: event.url.searchParams.get('notice')
	};
};

const placementInput = async (
	form: FormData,
	context: NonNullable<Awaited<ReturnType<typeof resolveContext>>>,
	existing?: {
		authorizationMode: 'legacy' | 'conversation';
		hostId: string | null;
		originRules: string[] | null;
	}
) => {
	const hostId = nullable(form.get('hostId'));
	if (hostId && existing?.authorizationMode !== 'legacy')
		throw new ConversationEmbedError(400, 'invalid-host');
	const name = String(form.get('name') ?? '').trim();
	if (name.length > 200) throw new ConversationEmbedError(400, 'invalid-name');
	const configuration = await context.embeds.getDistributionConfiguration(
		context.organization.id,
		context.conversation.id
	);
	const sourceId = nullable(form.get('sourceId'));
	if (
		!sourceId ||
		!configuration.sources.some((source) => source.id === sourceId && source.status === 'active')
	)
		throw new ConversationEmbedError(400, 'source-not-found');
	let originRules: string[];
	try {
		originRules = normalizePlacementOrigins(parseOriginLines(form.get('originRules')));
	} catch {
		throw new ConversationEmbedError(400, 'invalid-origin-policy');
	}
	if (
		existing?.authorizationMode === 'legacy' &&
		(hostId !== existing.hostId ||
			JSON.stringify(originRules) !==
				JSON.stringify(normalizePlacementOrigins(existing.originRules)))
	)
		throw new ConversationEmbedError(400, 'legacy-placement');
	return {
		name,
		hostId,
		originRules,
		sourceId,
		channel: nullable(form.get('channel'))
	};
};

const requireEditable = async (
	form: FormData,
	context: NonNullable<Awaited<ReturnType<typeof resolveContext>>>
) => {
	const placement = await context.embeds.getPlacement(
		context.organization.id,
		context.conversation.id,
		String(form.get('placementId') ?? '')
	);
	if (!placement.sourceId || !hasPlacementDomains(placement.originRules))
		throw new ConversationEmbedError(400, 'legacy-placement');
	return placement;
};

export const actions: Actions = {
	create: async (event) => {
		const context = await resolveContext(event);
		if (!context) return fail(404, { error: 'not-found' as const });
		const form = await event.request.formData();
		try {
			await context.embeds.createPlacement({
				organizationId: context.organization.id,
				conversationId: context.conversation.id,
				...(await placementInput(form, context))
			});
		} catch (cause) {
			return actionFailure(cause);
		}
		redirect(303, `${event.url.pathname}?notice=created`);
	},
	update: async (event) => {
		const context = await resolveContext(event);
		if (!context) return fail(404, { error: 'not-found' as const });
		const form = await event.request.formData();
		const expectedUpdatedAt = date(form.get('expectedUpdatedAt'));
		if (!expectedUpdatedAt) return fail(400, { error: 'invalid-form' as const });
		try {
			const existing = await requireEditable(form, context);
			await context.embeds.updatePlacement({
				organizationId: context.organization.id,
				conversationId: context.conversation.id,
				placementId: String(form.get('placementId') ?? ''),
				expectedUpdatedAt,
				...(await placementInput(form, context, existing))
			});
		} catch (cause) {
			return actionFailure(cause);
		}
		redirect(303, `${event.url.pathname}?notice=updated`);
	},
	setStatus: async (event) => {
		const context = await resolveContext(event);
		if (!context) return fail(404, { error: 'not-found' as const });
		const form = await event.request.formData();
		const expectedUpdatedAt = date(form.get('expectedUpdatedAt'));
		const status = String(form.get('status'));
		if (!expectedUpdatedAt || (status !== 'active' && status !== 'disabled'))
			return fail(400, { error: 'invalid-form' as const });
		try {
			if (status === 'active') await requireEditable(form, context);
			await context.embeds.setPlacementStatus({
				organizationId: context.organization.id,
				conversationId: context.conversation.id,
				placementId: String(form.get('placementId') ?? ''),
				expectedUpdatedAt,
				status
			});
		} catch (cause) {
			return actionFailure(cause);
		}
		redirect(303, `${event.url.pathname}?notice=${status}`);
	},
	rotate: async (event) => {
		const context = await resolveContext(event);
		if (!context) return fail(404, { error: 'not-found' as const });
		const form = await event.request.formData();
		const expectedUpdatedAt = date(form.get('expectedUpdatedAt'));
		if (!expectedUpdatedAt) return fail(400, { error: 'invalid-form' as const });
		try {
			await context.embeds.rotateLocator({
				organizationId: context.organization.id,
				conversationId: context.conversation.id,
				placementId: String(form.get('placementId') ?? ''),
				expectedUpdatedAt
			});
		} catch (cause) {
			return actionFailure(cause);
		}
		redirect(303, `${event.url.pathname}?notice=rotated`);
	}
};
