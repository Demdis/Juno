import { beforeEach, describe, expect, it, vi } from 'vitest';
import { error, redirect } from '@sveltejs/kit';
import { createRecipientOrganizationInvitations } from '$lib/server/repositories/organization-invitations';
import { actions, load } from './+page.server';

vi.mock('$lib/server/repositories/organization-invitations', () => ({
	createRecipientOrganizationInvitations: vi.fn()
}));
const get = vi.fn();
const respond = vi.fn();
const event = () => ({
	params: { invitationId: 'trusted-path-capability' },
	setHeaders: vi.fn(),
	request: {
		formData: vi.fn(() => {
			throw new Error('Browser fields are not authority');
		})
	}
});
beforeEach(() => {
	vi.resetAllMocks();
	vi.mocked(createRecipientOrganizationInvitations).mockReturnValue({ get, respond });
	get.mockResolvedValue({
		organizationName: 'Intended organization',
		role: 'participant',
		expiresAt: new Date('2030-01-01T00:00:00.000Z'),
		id: 'private-id',
		email: 'fixture@example.test',
		organizationId: 'private-organization',
		source: { private: true }
	});
});
describe('recipient invitation loader', () => {
	it('independently resolves the repository and returns only the narrow canonical DTO without mutation', async () => {
		const input = event();
		await expect(load(input as never)).resolves.toEqual({
			invitation: {
				organizationName: 'Intended organization',
				role: 'participant',
				expiresAt: '2030-01-01T00:00:00.000Z'
			}
		});
		expect(input.setHeaders).toHaveBeenCalledExactlyOnceWith({
			'cache-control': 'no-store',
			'referrer-policy': 'no-referrer'
		});
		expect(createRecipientOrganizationInvitations).toHaveBeenCalledExactlyOnceWith(input);
		expect(get).toHaveBeenCalledExactlyOnceWith(input.params.invitationId);
		expect(respond).not.toHaveBeenCalled();
		expect(input.request.formData).not.toHaveBeenCalled();
	});
	it('maps only HTTP 410 to unavailable and still sets privacy headers', async () => {
		get.mockImplementation(() => error(410));
		const input = event();
		await expect(load(input as never)).resolves.toEqual({ invitation: null });
		expect(input.setHeaders).toHaveBeenCalledOnce();
		expect(respond).not.toHaveBeenCalled();
	});
	it.each([403, 404, 500])('propagates HTTP %i', async (status) => {
		get.mockImplementation(() => error(status));
		await expect(load(event() as never)).rejects.toMatchObject({ status });
	});
	it('propagates redirects from independent repository resolution', async () => {
		vi.mocked(createRecipientOrganizationInvitations).mockImplementation(() =>
			redirect(303, '/auth/sign-in')
		);
		await expect(load(event() as never)).rejects.toMatchObject({
			status: 303,
			location: '/auth/sign-in'
		});
		expect(get).not.toHaveBeenCalled();
	});
	it('propagates unexpected failures unchanged', async () => {
		const failure = new Error('synthetic failure');
		get.mockRejectedValue(failure);
		await expect(load(event() as never)).rejects.toBe(failure);
	});
});
describe.each([
	['accept', 'accepted'],
	['reject', 'declined']
] as const)('recipient %s action', (choice, response) => {
	it('resolves independently, ignores browser fields and returns only the response enum', async () => {
		const input = event();
		respond.mockResolvedValue({ private: 'must not return repository result' });
		await expect(actions[choice]!(input as never)).resolves.toEqual({ response });
		expect(createRecipientOrganizationInvitations).toHaveBeenCalledExactlyOnceWith(input);
		expect(respond).toHaveBeenCalledExactlyOnceWith(input.params.invitationId, choice);
		expect(get).not.toHaveBeenCalled();
		expect(input.request.formData).not.toHaveBeenCalled();
	});
	it('awaits the mutation and propagates failure without a success response', async () => {
		let reject!: (cause: Error) => void;
		respond.mockReturnValue(
			new Promise((_resolve, fail) => {
				reject = fail;
			})
		);
		const failure = new Error('synthetic mutation failure');
		const pending = actions[choice]!(event() as never);
		const assertion = expect(pending).rejects.toBe(failure);
		reject(failure);
		await assertion;
	});
	it('propagates independent repository authorization failure before responding', async () => {
		vi.mocked(createRecipientOrganizationInvitations).mockImplementation(() => error(403));
		await expect(actions[choice]!(event() as never)).rejects.toMatchObject({ status: 403 });
		expect(respond).not.toHaveBeenCalled();
	});
});
