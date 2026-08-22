import { describe, expect, it, vi } from 'vitest';
import { createAuthEmailService } from './auth-email';

const copy = {
	subject: 'Subject',
	intro: 'Introduction',
	action: 'Continue',
	expires: 'Expires soon.',
	ignore: 'Ignore this email.'
};

describe('authentication email service', () => {
	it('stays disabled when no provider configuration is present', () => {
		expect(createAuthEmailService({}, fetch, false)).toBeUndefined();
	});

	it('logs auth links in the SvelteKit dev runtime', async () => {
		const info = vi.spyOn(console, 'info').mockImplementation(() => undefined);
		const service = createAuthEmailService({}, fetch, true)!;

		await service.sendPasswordReset({
			to: 'person@example.com',
			url: 'http://localhost:5173/auth/reset-password?token=dev-token',
			copy
		});

		expect(info).toHaveBeenCalledWith(
			'[auth-email] password-reset for person@example.com\nhttp://localhost:5173/auth/reset-password?token=dev-token'
		);
		info.mockRestore();
	});

	it('fails closed when provider configuration is incomplete', () => {
		expect(() => createAuthEmailService({ RESEND_API_KEY: 'secret' })).toThrow(
			'RESEND_API_KEY and AUTH_EMAIL_FROM must be configured together.'
		);
		expect(() => createAuthEmailService({ AUTH_EMAIL_FROM: 'Juno <auth@example.com>' })).toThrow(
			'RESEND_API_KEY and AUTH_EMAIL_FROM must be configured together.'
		);
	});

	it('sends verification email through Resend without exposing the API key in its body', async () => {
		const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response('{}', { status: 200 }));
		const service = createAuthEmailService(
			{
				RESEND_API_KEY: 'resend-secret',
				AUTH_EMAIL_FROM: 'Juno <auth@example.com>'
			},
			fetcher
		)!;

		await service.sendVerification({
			to: 'person@example.com',
			url: 'https://juno.example/api/auth/verify-email?token=a&callbackURL=%2Faccount',
			copy: { ...copy, subject: 'Verify your Juno email address' }
		});

		expect(fetcher).toHaveBeenCalledOnce();
		const [url, init] = fetcher.mock.calls[0];
		expect(url).toBe('https://api.resend.com/emails');
		expect(init?.headers).toEqual({
			Authorization: 'Bearer resend-secret',
			'Content-Type': 'application/json'
		});
		const body = JSON.parse(String(init?.body));
		expect(body).toMatchObject({
			from: 'Juno <auth@example.com>',
			to: ['person@example.com'],
			subject: 'Verify your Juno email address'
		});
		expect(body.html).toContain('color-scheme" content="light dark"');
		expect(body.html).toContain('background-color:#183a2a');
		expect(body.html).toContain('background-image:linear-gradient(#183a2a,#183a2a)');
		expect(body.html).toContain('@media (prefers-color-scheme: dark)');
		expect(body.html).toContain('color: #183a2a !important;');
		expect(body.html).not.toContain('background:#171717');
		expect(String(init?.body)).not.toContain('resend-secret');
	});

	it('reports rejected provider requests without including response details', async () => {
		const fetcher = vi
			.fn<typeof fetch>()
			.mockResolvedValue(new Response('provider detail', { status: 403 }));
		const service = createAuthEmailService(
			{
				RESEND_API_KEY: 'resend-secret',
				AUTH_EMAIL_FROM: 'Juno <auth@example.com>'
			},
			fetcher
		)!;

		await expect(
			service.sendPasswordReset({
				to: 'person@example.com',
				url: 'https://juno.example/reset',
				copy
			})
		).rejects.toThrow('Resend rejected an authentication email with status 403.');
	});
});
