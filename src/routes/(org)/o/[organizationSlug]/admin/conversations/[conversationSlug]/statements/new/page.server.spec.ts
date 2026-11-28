import { beforeEach, describe, expect, it, vi } from 'vitest';
import { error } from '@sveltejs/kit';
import { createRequestOrganizationsRepository } from '$lib/server/repositories/request-organizations';
import { actions, load } from './+page.server';

vi.mock('$lib/server/repositories/request-organizations', () => ({
	createRequestOrganizationsRepository: vi.fn()
}));
vi.mock('$lib/paraglide/messages', () => ({
	organization_admin_settings_organization_not_found: () => 'Organization not found',
	organization_admin_conversation_not_found: () => 'Conversation not found',
	organization_admin_add_statement_language_required: () => 'Language required',
	organization_admin_statement_body_invalid: () => 'Invalid statement'
}));

const repository = {
	findOrganizationBySlug: vi.fn(),
	findConversationBySlug: vi.fn(),
	requireConversationPermission: vi.fn(),
	createAdminStatement: vi.fn()
};
const conversation = {
	id: 'trusted-conversation',
	defaultLanguage: 'cs',
	additionalLanguages: ['en', 'sk'],
	pendingStatementsVisible: false
};
const request = (bodies: Record<string, string> = {}) => {
	const form = new FormData();
	for (const [language, body] of Object.entries(bodies)) form.set(`body-${language}`, body);
	form.set('organizationId', 'foreign-org');
	form.set('conversationId', 'foreign-conversation');
	return {
		params: { organizationSlug: 'route-org', conversationSlug: 'route-conversation' },
		url: new URL('https://example.test/new?organizationId=foreign&conversationId=foreign'),
		parent: vi.fn().mockResolvedValue({
			conversation: { id: 'foreign-conversation' },
			conversationPermissions: { canCreateStatements: true, canModerate: true }
		}),
		request: { formData: vi.fn().mockResolvedValue(form) },
		locals: {
			log: { set: vi.fn() },
			services: { liveUpdates: { invalidate: vi.fn() } }
		}
	};
};
const invoke = (operation: 'load' | 'action', event: ReturnType<typeof request>) =>
	operation === 'load' ? load(event as never) : actions.default!(event as never);

beforeEach(() => {
	vi.resetAllMocks();
	vi.mocked(createRequestOrganizationsRepository).mockReturnValue(repository as never);
	repository.findOrganizationBySlug.mockResolvedValue({ id: 'trusted-org', slug: 'route-org' });
	repository.findConversationBySlug.mockResolvedValue(conversation);
	repository.requireConversationPermission.mockResolvedValue(undefined);
	repository.createAdminStatement.mockResolvedValue({ status: 'created', id: 'new-statement' });
});

// Role names describe central authorization outcomes, not a replacement role-policy implementation.
for (const operation of ['load', 'action'] as const) {
	describe(`statement creation ${operation}`, () => {
		it.each(['owner', 'admin'])('allows the authorized %s using trusted scope only', async () => {
			const event = request({ en: '  Original  ', cs: '  Translation  ' });
			await expect(invoke(operation, event)).resolves.toEqual(
				operation === 'load'
					? { languages: ['cs', 'en', 'sk'], preferredLanguage: 'en' }
					: { created: true }
			);
			expect(repository.findOrganizationBySlug).toHaveBeenCalledExactlyOnceWith('route-org');
			expect(repository.findConversationBySlug).toHaveBeenCalledExactlyOnceWith(
				'trusted-org',
				'route-conversation'
			);
			expect(repository.requireConversationPermission).toHaveBeenCalledExactlyOnceWith(
				'trusted-org',
				'trusted-conversation',
				{ statement: ['create'] }
			);
			expect(event.parent).not.toHaveBeenCalled();
			if (operation === 'load') {
				expect(event.request.formData).not.toHaveBeenCalled();
				expect(repository.createAdminStatement).not.toHaveBeenCalled();
			} else {
				expect(repository.createAdminStatement).toHaveBeenCalledExactlyOnceWith({
					organizationId: 'trusted-org',
					conversationId: 'trusted-conversation',
					body: 'Original',
					originalLanguage: 'en',
					translations: [{ language: 'cs', body: 'Translation' }]
				});
			}
		});

		it.each(['viewer', 'moderator', 'scoped viewer', 'scoped moderator', 'participant'])(
			'denies %s before body parsing or creation despite malicious parent flags',
			async () => {
				repository.requireConversationPermission.mockImplementationOnce(async () => error(403));
				const event = request({ en: 'Valid' });
				await expect(invoke(operation, event)).rejects.toMatchObject({ status: 403 });
				expect(event.request.formData).not.toHaveBeenCalled();
				expect(repository.createAdminStatement).not.toHaveBeenCalled();
				expect(event.parent).not.toHaveBeenCalled();
			}
		);

		it.each(['organization', 'conversation', 'read'] as const)(
			'preserves earlier %s failure without parsing',
			async (failure) => {
				if (failure === 'organization')
					repository.findOrganizationBySlug.mockResolvedValueOnce(null);
				if (failure === 'conversation')
					repository.findConversationBySlug.mockResolvedValueOnce(null);
				if (failure === 'read')
					repository.findConversationBySlug.mockImplementationOnce(async () => error(403));
				const event = request({ en: 'Valid' });
				await expect(invoke(operation, event)).rejects.toMatchObject(
					failure === 'read'
						? { status: 403 }
						: {
								status: 404,
								body: {
									message:
										failure === 'organization' ? 'Organization not found' : 'Conversation not found'
								}
							}
				);
				expect(repository.requireConversationPermission).not.toHaveBeenCalled();
				expect(event.request.formData).not.toHaveBeenCalled();
				expect(repository.createAdminStatement).not.toHaveBeenCalled();
				if (failure === 'organization')
					expect(repository.findConversationBySlug).not.toHaveBeenCalled();
			}
		);

		it('awaits creation permission before completion, parsing or mutation', async () => {
			let allow!: () => void;
			let checked!: () => void;
			const permission = new Promise<void>((resolve) => {
				allow = resolve;
			});
			const started = new Promise<void>((resolve) => {
				checked = resolve;
			});
			repository.requireConversationPermission.mockImplementationOnce(() => {
				checked();
				return permission;
			});
			const event = request({ en: 'Valid' });
			let completed = false;
			const result = Promise.resolve(invoke(operation, event)).then((value) => {
				completed = true;
				return value;
			});
			await started;
			await Promise.resolve();
			expect(completed).toBe(false);
			expect(event.request.formData).not.toHaveBeenCalled();
			expect(repository.createAdminStatement).not.toHaveBeenCalled();
			allow();
			await result;
		});
	});
}

describe('authorized statement form semantics', () => {
	it('retains empty-language validation with trimmed bodies', async () => {
		await expect(invoke('action', request({ en: '  ' }))).resolves.toMatchObject({
			status: 400,
			data: { message: 'Language required', bodies: { en: '', cs: '', sk: '' } }
		});
		expect(repository.createAdminStatement).not.toHaveBeenCalled();
	});
	it.each(['invalid', 'invalid-translation'])('retains %s validation', async (status) => {
		repository.createAdminStatement.mockResolvedValueOnce({ status });
		const event = request({ cs: '  Původní  ', sk: '  Preklad  ' });
		await expect(invoke('action', event)).resolves.toMatchObject({
			status: 400,
			data: { message: 'Invalid statement', bodies: { cs: 'Původní', en: '', sk: 'Preklad' } }
		});
		expect(repository.createAdminStatement).toHaveBeenCalledWith(
			expect.objectContaining({
				originalLanguage: 'cs',
				body: 'Původní',
				translations: [{ language: 'sk', body: 'Preklad' }]
			})
		);
		expect(event.locals.log.set).not.toHaveBeenCalled();
		expect(event.locals.services.liveUpdates.invalidate).not.toHaveBeenCalled();
	});
	it.each([false, true])(
		'retains logging and conditional live invalidation (%s)',
		async (visible) => {
			repository.findConversationBySlug.mockResolvedValueOnce({
				...conversation,
				pendingStatementsVisible: visible
			});
			const event = request({ en: 'Valid' });
			await expect(invoke('action', event)).resolves.toEqual({ created: true });
			expect(event.locals.services.liveUpdates.invalidate).toHaveBeenCalledTimes(visible ? 1 : 0);
			expect(event.locals.log.set).toHaveBeenCalledWith({
				organization: { id: 'trusted-org', slug: 'route-org' },
				outcome: {
					action: 'conversation_statement_created',
					conversationId: 'trusted-conversation',
					statementId: 'new-statement'
				}
			});
		}
	);
});
