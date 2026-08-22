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
	if (!permissions.canEditSources) {
		redirect(303, `/o/${organization.slug}/admin/sources`);
	}
	return {};
};

export const actions: Actions = {
	default: async (event) => {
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
	}
};
