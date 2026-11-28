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

	it('does not offer console-only organization invitation delivery or log invitation links', () => {
		const info = vi.spyOn(console, 'info').mockImplementation(() => undefined);
		const fetcher = vi.fn<typeof fetch>();
		expect(createAuthEmailService({}, fetcher, true)?.sendOrganizationInvitation).toBeUndefined();
		expect(fetcher).not.toHaveBeenCalled();
		expect(info).not.toHaveBeenCalled();
		info.mockRestore();
	});

	it('delivers organization invitations only through the configured provider without logging links', async () => {
		const info = vi.spyOn(console, 'info').mockImplementation(() => undefined);
		const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response('{}', { status: 200 }));
		const service = createAuthEmailService(
			{ RESEND_API_KEY: 'test-secret', AUTH_EMAIL_FROM: 'auth@example.test' },
			fetcher
		)!;
		await service.sendOrganizationInvitation!({
			to: 'recipient@example.test',
			url: 'https://juno.example/account/invitations/test-id',
			copy
		});
		const body = JSON.parse(String(fetcher.mock.calls[0][1]?.body));
		expect(body.to).toEqual(['recipient@example.test']);
		expect(body.text).toContain('/account/invitations/test-id');
		expect(info).not.toHaveBeenCalled();
		info.mockRestore();
	});

	it('escapes invitation HTML and keeps rejected-provider details and capabilities out of errors and logs', async () => {
		const info = vi.spyOn(console, 'info').mockImplementation(() => undefined);
		const fetcher = vi
			.fn<typeof fetch>()
			.mockResolvedValue(new Response('private-provider-detail', { status: 403 }));
		try {
			const service = createAuthEmailService(
				{ RESEND_API_KEY: 'fixture-private-key', AUTH_EMAIL_FROM: 'auth@example.test' },
				fetcher,
				false
			)!;
			await expect(
				service.sendOrganizationInvitation!({
					to: 'recipient@example.test',
					url: 'https://juno.example/account/invitations/private-capability',
					copy: { ...copy, intro: '<script>fixture</script> & organization' }
				})
			).rejects.toThrow(/^Resend rejected an authentication email with status 403\.$/);
			const body = JSON.parse(String(fetcher.mock.calls[0][1]?.body));
			expect(body.html).toContain('&lt;script&gt;fixture&lt;/script&gt; &amp; organization');
			expect(body.html).not.toContain('<script>fixture</script>');
			expect(String(fetcher.mock.calls[0][1]?.body)).not.toContain('fixture-private-key');
			expect(info).not.toHaveBeenCalled();
		} finally {
			info.mockRestore();
		}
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
