import {
	buildEmbedLoaderMarkup,
	parseOriginLines,
	summarizeEmbedOrigins
} from '$lib/embed/administration';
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
				createdAt: placement.createdAt.toISOString(),
				updatedAt: placement.updatedAt.toISOString(),
				disabledAt: placement.disabledAt?.toISOString() ?? null,
				origins: summarizeEmbedOrigins({ policy, host, placementRules: placement.originRules }),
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

const placementInput = (form: FormData) => ({
	name: String(form.get('name') ?? ''),
	hostId: nullable(form.get('hostId')),
	originRules:
		form.get('narrowOrigins') === 'yes' ? parseOriginLines(form.get('originRules')) : null,
	sourceId: nullable(form.get('sourceId')),
	channel: nullable(form.get('channel'))
});

export const actions: Actions = {
	create: async (event) => {
		const context = await resolveContext(event);
		if (!context) return fail(404, { error: 'not-found' as const });
		const form = await event.request.formData();
		try {
			await context.embeds.createPlacement({
				organizationId: context.organization.id,
				conversationId: context.conversation.id,
				...placementInput(form)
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
			await context.embeds.updatePlacement({
				organizationId: context.organization.id,
				conversationId: context.conversation.id,
				placementId: String(form.get('placementId') ?? ''),
				expectedUpdatedAt,
				...placementInput(form)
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
