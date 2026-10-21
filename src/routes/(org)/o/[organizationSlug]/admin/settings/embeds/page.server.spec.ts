import * as m from '$lib/paraglide/messages';
import { createRequestOrganizationsContext } from '$lib/server/repositories/request-organizations';
import { error, fail, isHttpError, isRedirect, redirect } from '@sveltejs/kit';
import { pathToFileURL } from 'node:url';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { actions, load } from './+page.server';

vi.mock('$lib/server/repositories/request-organizations', () => ({
	createRequestOrganizationsContext: vi.fn()
}));

const actionNames = ['updatePolicy', 'createHost', 'updateHost', 'setHostStatus'] as const;
const event = (action?: string) => {
	const url = new URL(
		`https://example.test/o/acme/admin/settings/embeds${action ? `?/${action}` : ''}`
	);
	return {
		params: { organizationSlug: 'acme' },
		url,
		route: { id: '/o/[organizationSlug]/admin/settings/embeds' },
		request: new Request(
			url,
			action
				? {
						method: 'POST',
						headers: { accept: 'text/html', 'content-type': 'application/x-www-form-urlencoded' },
						body: 'organizationId=untrusted&hostId=legacy&enabled=true&allowedOrigins=https%3A%2F%2Fevil.test'
					}
				: undefined
		),
		tracing: { enabled: false, root: {}, current: {} }
	} as never;
};

const setup = (
	organization: { id: string; slug: string } | null = { id: 'trusted', slug: 'canonical org' }
) => {
	const findOrganizationBySlug = vi.fn().mockResolvedValue(organization);
	const requirePermission = vi.fn().mockResolvedValue(undefined);
	// Deliberately expose no configuration or mutation methods: touching one fails the test.
	vi.mocked(createRequestOrganizationsContext).mockReturnValue({
		repository: { findOrganizationBySlug },
		authorization: { require: requirePermission }
	} as never);
	return { findOrganizationBySlug, requirePermission };
};

beforeEach(() => vi.clearAllMocks());

describe('retired organization embed setup', () => {
	it('independently authorizes GET and redirects to the encoded canonical organization settings', async () => {
		const { findOrganizationBySlug, requirePermission } = setup();
		const requestEvent = event();
		await expect(load(requestEvent)).rejects.toMatchObject({
			status: 303,
			location: '/o/canonical%20org/admin/settings'
		});
		expect(createRequestOrganizationsContext).toHaveBeenCalledExactlyOnceWith(requestEvent);
		expect(findOrganizationBySlug).toHaveBeenCalledExactlyOnceWith('acme');
		expect(requirePermission).toHaveBeenCalledExactlyOnceWith('trusted', {
			organization: ['update']
		});
	});

	for (const operation of ['GET', ...actionNames] as const) {
		const invoke = () =>
			operation === 'GET' ? load(event()) : actions[operation]!(event(operation));

		it(`${operation} returns localized 404 before authorization when the organization is missing`, async () => {
			const { requirePermission } = setup(null);
			await expect(invoke()).rejects.toSatisfy(
				(cause) =>
					isHttpError(cause, 404) &&
					cause.body.message === m.organization_admin_organization_not_found()
			);
			expect(requirePermission).not.toHaveBeenCalled();
		});

		it.each(['unauthenticated', 'forbidden'] as const)(
			`${operation} preserves %s authorization precedence`,
			async (denial) => {
				const { requirePermission } = setup();
				requirePermission.mockImplementation(async () => {
					if (denial === 'unauthenticated') redirect(303, '/auth/sign-in');
					error(403, 'Forbidden');
				});
				await expect(invoke()).rejects.toMatchObject(
					denial === 'unauthenticated'
						? { status: 303, location: '/auth/sign-in' }
						: { status: 403 }
				);
				expect(requirePermission).toHaveBeenCalledExactlyOnceWith('trusted', {
					organization: ['update']
				});
			}
		);
	}

	it.each(actionNames)(
		'authorizes %s itself, then throws localized HttpError 410 without reading the old body',
		async (action) => {
			const { findOrganizationBySlug, requirePermission } = setup();
			const requestEvent = event(action);
			const readBody = vi.spyOn((requestEvent as { request: Request }).request, 'formData');
			await expect(actions[action]!(requestEvent)).rejects.toSatisfy(
				(cause) =>
					isHttpError(cause, 410) &&
					cause.body.message === m.conversation_admin_distribution_retired_description()
			);
			expect(createRequestOrganizationsContext).toHaveBeenCalledExactlyOnceWith(requestEvent);
			expect(findOrganizationBySlug).toHaveBeenCalledExactlyOnceWith('acme');
			expect(requirePermission).toHaveBeenCalledExactlyOnceWith('trusted', {
				organization: ['update']
			});
			expect(readBody).not.toHaveBeenCalled();
			expect((requestEvent as { request: Request }).request.bodyUsed).toBe(false);
		}
	);
});

// Real Kit action dispatch, with the relevant native HTML leaf-load control flow modeled
// from runtime/server/page/index.js: failures run load; errors skip the leaf load.
// This intentionally does not claim full SSR or native authenticated HTTP verification.
const renderHtml = async (action: string, useOldFailure = false) => {
	const runtimeUrl = pathToFileURL(
		`${process.cwd()}/node_modules/@sveltejs/kit/src/runtime/server/page/actions.js`
	).href;
	const loadSpy = vi.fn(load);
	const requestEvent = event(action);
	vi.stubGlobal('__SVELTEKIT_SERVER_TRACING_ENABLED__', false);
	try {
		const { handle_action_request } = await import(/* @vite-ignore */ runtimeUrl);
		const result = await handle_action_request(
			requestEvent,
			{},
			{
				actions: useOldFailure
					? { [action]: () => fail(410, { error: 'embed-setup-retired' }) }
					: actions
			}
		);
		let response: Response;
		try {
			// Kit throws an action error before calling load_server_data for the leaf.
			if (result.type === 'error') throw result.error;
			if (result.type === 'redirect') redirect(result.status, result.location);
			await loadSpy(requestEvent);
			response = new Response(null, { status: result.status });
		} catch (cause) {
			if (isRedirect(cause))
				response = new Response(null, {
					status: cause.status,
					headers: { location: cause.location }
				});
			else if (isHttpError(cause))
				response = new Response(cause.body.message, {
					status: cause.status,
					headers: { 'content-type': 'text/html' }
				});
			else throw cause;
		}
		return { response, loadSpy };
	} finally {
		vi.unstubAllGlobals();
	}
};

describe('HTML leaf-load regression model with installed SvelteKit action dispatch', () => {
	it('reproduces the old fail(410) being replaced by the redirecting load', async () => {
		setup();
		const { response, loadSpy } = await renderHtml('updatePolicy', true);
		expect(response.status).toBe(303);
		expect(response.headers.get('location')).toBe('/o/canonical%20org/admin/settings');
		expect(loadSpy).toHaveBeenCalledOnce();
	});

	it.each(actionNames)(
		'%s preserves HTML 410 and skips the redirecting leaf load',
		async (action) => {
			const { requirePermission } = setup();
			const { response, loadSpy } = await renderHtml(action);
			expect(response.status).toBe(410);
			expect(response.headers.get('location')).toBeNull();
			expect(response.headers.get('content-type')).toContain('text/html');
			expect(await response.text()).toContain(
				m.conversation_admin_distribution_retired_description()
			);
			expect(loadSpy).not.toHaveBeenCalled();
			expect(requirePermission).toHaveBeenCalledExactlyOnceWith('trusted', {
				organization: ['update']
			});
		}
	);
});
