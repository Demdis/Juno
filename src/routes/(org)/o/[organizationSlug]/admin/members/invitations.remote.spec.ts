import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { z } from 'zod';
import {
	createOrganizationInvitation,
	cancelOrganizationInvitation,
	resendOrganizationInvitation
} from './invitations.remote';
import { createRequestOrganizationInvitations } from '$lib/server/repositories/organization-invitations';
const repository = vi.hoisted(() => ({
	create: vi.fn(),
	cancel: vi.fn(),
	resend: vi.fn(),
	list: vi.fn()
}));
const request = vi.hoisted(() => ({}));
vi.mock('$app/server', () => ({
	getRequestEvent: () => request,
	command: (schema: z.ZodType, handler: (input: unknown) => Promise<unknown>) =>
		Object.assign(async (input: unknown) => handler(schema.parse(input)), {
			__: { type: 'command' }
		})
}));
vi.mock('$lib/server/repositories/organization-invitations', async (importOriginal) => {
	const actual =
		await importOriginal<typeof import('$lib/server/repositories/organization-invitations')>();
	return { ...actual, createRequestOrganizationInvitations: vi.fn(async () => repository) };
});
const email = ['recipient', 'example.test'].join(String.fromCharCode(64));
const id = String(41);
const canonical = [{ id, email, role: 'viewer', status: 'pending' }];
describe('admin invitation commands', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		repository.list.mockResolvedValue(canonical);
	});
	it.each(['participant', 'viewer', 'moderator', 'admin'] as const)(
		'creates validated %s and awaits mutation before listing',
		async (role) => {
			let finish!: () => void;
			repository.create.mockImplementationOnce(
				() =>
					new Promise<void>((resolve) => {
						finish = resolve;
					})
			);
			const pending = createOrganizationInvitation({ organizationSlug: ' trusted ', email, role });
			await vi.waitFor(() =>
				expect(repository.create).toHaveBeenCalledExactlyOnceWith(email, role)
			);
			expect(repository.list).not.toHaveBeenCalled();
			expect(createRequestOrganizationInvitations).toHaveBeenCalledExactlyOnceWith(
				request,
				'trusted'
			);
			finish();
			expect(await pending).toBe(canonical);
		}
	);
	it('cancels through the request bound selector and canonical list', async () => {
		repository.cancel.mockResolvedValue(undefined);
		expect(
			await cancelOrganizationInvitation({ organizationSlug: 'trusted', invitationId: id })
		).toBe(canonical);
		expect(createRequestOrganizationInvitations).toHaveBeenCalledExactlyOnceWith(
			request,
			'trusted'
		);
		expect(repository.cancel).toHaveBeenCalledExactlyOnceWith(id);
		expect(repository.cancel.mock.invocationCallOrder[0]).toBeLessThan(
			repository.list.mock.invocationCallOrder[0]
		);
	});
	it.each(['cancel', 'resend'] as const)(
		'awaits %s before reading the canonical list',
		async (operation) => {
			let finish!: (value: unknown) => void;
			repository[operation].mockImplementationOnce(
				() =>
					new Promise((resolve) => {
						finish = resolve;
					})
			);
			const command =
				operation === 'cancel' ? cancelOrganizationInvitation : resendOrganizationInvitation;
			const pending = command({ organizationSlug: 'trusted', invitationId: id });
			await vi.waitFor(() => expect(repository[operation]).toHaveBeenCalledOnce());
			expect(repository.list).not.toHaveBeenCalled();
			finish({ outcome: 'renewed', invitationId: id, invitationPath: '/' + id });
			await pending;
			expect(repository.list).toHaveBeenCalledOnce();
		}
	);
	it.each(['renewed', 'replaced'] as const)(
		'returns server %s identity, path, and list',
		async (outcome) => {
			const result = { outcome, invitationId: String(42), invitationPath: '/' + String(42) };
			repository.resend.mockResolvedValue(result);
			expect(
				await resendOrganizationInvitation({ organizationSlug: 'trusted', invitationId: id })
			).toEqual({ ...result, invitations: canonical });
			expect(createRequestOrganizationInvitations).toHaveBeenCalledExactlyOnceWith(
				request,
				'trusted'
			);
			expect(repository.resend).toHaveBeenCalledExactlyOnceWith(id);
			expect(repository.resend.mock.invocationCallOrder[0]).toBeLessThan(
				repository.list.mock.invocationCallOrder[0]
			);
		}
	);
	it.each([
		{ organizationSlug: '' },
		{ organizationSlug: 'x'.repeat(101) },
		{ email: 'invalid' },
		{ email: 'x'.repeat(321) },
		{ role: 'owner' },
		{ role: 'admin,owner' },
		{ organizationId: 'foreign' },
		{ participantId: 'foreign' },
		{ status: 'accepted' },
		{ next: 'foreign' }
	])('rejects invalid create input before access', async (extra) => {
		await expect(
			Reflect.apply(createOrganizationInvitation, undefined, [
				{ organizationSlug: 'trusted', email, role: 'viewer', ...extra }
			])
		).rejects.toThrow();
		expect(createRequestOrganizationInvitations).not.toHaveBeenCalled();
		expect(repository.create).not.toHaveBeenCalled();
	});
	it.each([cancelOrganizationInvitation, resendOrganizationInvitation])(
		'validates mutation locators and fails closed',
		async (command) => {
			for (const extra of [
				{ invitationId: '' },
				{ invitationId: 'x'.repeat(257) },
				{ organizationSlug: '' },
				{ organizationSlug: 'x'.repeat(101) },
				{ organizationId: 'foreign' },
				{ role: 'owner' },
				{ unknown: true }
			]) {
				await expect(
					command({ organizationSlug: 'trusted', invitationId: id, ...extra })
				).rejects.toThrow();
			}
			expect(createRequestOrganizationInvitations).not.toHaveBeenCalled();
			expect(repository.cancel).not.toHaveBeenCalled();
			expect(repository.resend).not.toHaveBeenCalled();
		}
	);
	it('delegates foreign slug authorization independently on every call', async () => {
		vi.mocked(createRequestOrganizationInvitations).mockRejectedValueOnce(new Error('denied'));
		await expect(
			createOrganizationInvitation({ organizationSlug: 'foreign', email, role: 'viewer' })
		).rejects.toThrow();
		expect(repository.create).not.toHaveBeenCalled();
		expect(repository.list).not.toHaveBeenCalled();
	});
	it.each(['create', 'cancel', 'resend'] as const)(
		'does not list following %s denial',
		async (operation) => {
			repository[operation].mockRejectedValueOnce(new Error('denied'));
			const command =
				operation === 'create'
					? () =>
							createOrganizationInvitation({ organizationSlug: 'trusted', email, role: 'viewer' })
					: () =>
							(operation === 'cancel'
								? cancelOrganizationInvitation
								: resendOrganizationInvitation)({ organizationSlug: 'trusted', invitationId: id });
			await expect(command()).rejects.toThrow();
			expect(repository.list).not.toHaveBeenCalled();
		}
	);
});
