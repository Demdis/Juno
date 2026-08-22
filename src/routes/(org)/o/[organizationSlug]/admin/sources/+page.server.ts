import * as m from '$lib/paraglide/messages';
import { OrganizationSourceError } from '$lib/server/repositories/organization-sources';
import { createRequestOrganizationsContext } from '$lib/server/repositories/request-organizations';
import { fail, isHttpError, redirect, type RequestEvent } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

const findOrganization = async (event: RequestEvent) => {
	const context = createRequestOrganizationsContext(event);
	const organizationSlug = event.params.organizationSlug;
	if (!organizationSlug) return null;
	const organization = await context.repository.findOrganizationBySlug(organizationSlug);
	if (!organization) return null;
	return { ...context, organization };
};

const actionFailure = (cause: unknown) => {
	if (cause instanceof OrganizationSourceError) {
		const messages = {
			'invalid-name': m.organization_sources_error_invalid_name(),
			'note-too-long': m.organization_sources_error_note_too_long(),
			'invalid-tags': m.organization_sources_error_invalid_tags(),
			'not-found': m.organization_sources_error_not_found(),
			stale: m.organization_sources_error_stale()
		};
		return fail(cause.status, { message: messages[cause.code] });
	}
	if (isHttpError(cause) && cause.status >= 400 && cause.status < 500) {
		return fail(cause.status, { message: cause.body.message });
	}
	throw cause;
};

const parseTags = (formData: FormData) =>
	String(formData.get('tags') ?? '')
		.split(',')
		.map((tag) => tag.trim())
		.filter(Boolean);

export const load: PageServerLoad = async (event) => {
	const { organization, permissions } = await event.parent();
	const sources = createRequestOrganizationsContext(event).sources;
	const status = event.url.searchParams.get('status');
	const filters: {
		search?: string;
		status?: 'active' | 'disabled';
		tag?: string;
	} = {
		search: event.url.searchParams.get('search') ?? undefined,
		status: status === 'active' || status === 'disabled' ? status : undefined,
		tag: event.url.searchParams.get('tag') ?? undefined
	};
	return {
		sources: (await sources.list(organization.id, filters)).map((source) => ({
			...source,
			createdAt: source.createdAt.toISOString(),
			updatedAt: source.updatedAt.toISOString()
		})),
		filters,
		canEdit: permissions.canEditSources,
		notice: event.url.searchParams.get('notice')
	};
};

export const actions: Actions = {
	create: async (event) => {
		const context = await findOrganization(event);
		if (!context)
			return fail(404, { message: m.organization_sources_error_organization_not_found() });
		const formData = await event.request.formData();
		try {
			const source = await context.sources.create({
				organizationId: context.organization.id,
				name: String(formData.get('name') ?? ''),
				note: String(formData.get('note') ?? ''),
				tags: parseTags(formData)
			});
			event.locals.log.set({
				organization: { id: context.organization.id, slug: context.organization.slug },
				outcome: { action: 'source_created', sourceId: source.id }
			});
		} catch (cause) {
			return actionFailure(cause);
		}
		redirect(303, `/o/${context.organization.slug}/admin/sources?notice=created`);
	},

	update: async (event) => {
		const context = await findOrganization(event);
		if (!context)
			return fail(404, { message: m.organization_sources_error_organization_not_found() });
		const formData = await event.request.formData();
		const sourceId = String(formData.get('sourceId') ?? '').trim();
		const expectedUpdatedAt = new Date(String(formData.get('expectedUpdatedAt') ?? ''));
		if (!sourceId || Number.isNaN(expectedUpdatedAt.getTime())) {
			return fail(400, { message: m.organization_sources_error_invalid_update() });
		}
		try {
			await context.sources.update({
				organizationId: context.organization.id,
				sourceId,
				expectedUpdatedAt,
				name: String(formData.get('name') ?? ''),
				note: String(formData.get('note') ?? ''),
				tags: parseTags(formData)
			});
		} catch (cause) {
			return actionFailure(cause);
		}
		redirect(303, `/o/${context.organization.slug}/admin/sources?notice=updated`);
	},

	setStatus: async (event) => {
		const context = await findOrganization(event);
		if (!context)
			return fail(404, { message: m.organization_sources_error_organization_not_found() });
		const formData = await event.request.formData();
		const sourceId = String(formData.get('sourceId') ?? '').trim();
		const status = String(formData.get('status') ?? '');
		const expectedUpdatedAt = new Date(String(formData.get('expectedUpdatedAt') ?? ''));
		if (
			!sourceId ||
			(status !== 'active' && status !== 'disabled') ||
			Number.isNaN(expectedUpdatedAt.getTime())
		) {
			return fail(400, { message: m.organization_sources_error_invalid_status() });
		}
		try {
			await context.sources.setStatus({
				organizationId: context.organization.id,
				sourceId,
				status,
				expectedUpdatedAt
			});
		} catch (cause) {
			return actionFailure(cause);
		}
		redirect(303, `/o/${context.organization.slug}/admin/sources?notice=${status}`);
	}
};
