import { dev } from '$app/environment';

const resendEndpoint = 'https://api.resend.com/emails';

export interface AuthEmailEnvironment {
	RESEND_API_KEY?: string;
	AUTH_EMAIL_FROM?: string;
}

export interface AuthEmailCopy {
	subject: string;
	intro: string;
	action: string;
	expires: string;
	ignore: string;
}

interface AuthEmailMessage extends AuthEmailCopy {
	to: string;
	url: string;
}

interface AuthEmailInput {
	to: string;
	url: string;
	copy: AuthEmailCopy;
}

export interface AuthEmailService {
	sendPasswordReset(input: AuthEmailInput): Promise<void>;
	sendVerification(input: AuthEmailInput): Promise<void>;
}

const escapeHtml = (value: string) =>
	value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&#039;');

const emailHtml = ({ intro, action, url, expires, ignore }: AuthEmailMessage) => {
	const safeUrl = escapeHtml(url);
	return `<!doctype html>
<html lang="en">
<body style="margin:0;background:#f6f5f2;color:#171717;font-family:Arial,sans-serif">
  <div style="max-width:560px;margin:0 auto;padding:40px 20px">
    <div style="background:#fff;border:1px solid #e5e3de;border-radius:12px;padding:32px">
      <p style="margin:0 0 24px;font-size:24px;font-weight:700">Juno</p>
      <p style="margin:0 0 24px;line-height:1.6">${escapeHtml(intro)}</p>
      <p style="margin:0 0 24px">
        <a href="${safeUrl}" style="display:inline-block;border-radius:8px;background:#171717;color:#fff;padding:12px 18px;text-decoration:none;font-weight:600">${escapeHtml(action)}</a>
      </p>
      <p style="margin:0;color:#68645d;font-size:14px;line-height:1.5">${escapeHtml(expires)}</p>
      <p style="margin:16px 0 0;color:#68645d;font-size:14px;line-height:1.5">${escapeHtml(ignore)}</p>
    </div>
  </div>
</body>
</html>`;
};

const emailText = ({ intro, action, url, expires, ignore }: AuthEmailMessage) =>
	`Juno\n\n${intro}\n\n${action}: ${url}\n\n${expires}\n\n${ignore}`;

const logAuthEmail = (kind: 'verification' | 'password-reset', to: string, url: string) => {
	// Development-only delivery intentionally prints the sign-in URL for local testing.
	// eslint-disable-next-line no-console
	console.info(`[auth-email] ${kind} for ${to}\n${url}`);
};

const createConsoleAuthEmailService = (): AuthEmailService => ({
	sendVerification: async ({ to, url }) => logAuthEmail('verification', to, url),
	sendPasswordReset: async ({ to, url }) => logAuthEmail('password-reset', to, url)
});

export function createAuthEmailService(
	environment: AuthEmailEnvironment,
	fetcher: typeof fetch = fetch,
	logToConsole = dev
): AuthEmailService | undefined {
	const apiKey = environment.RESEND_API_KEY?.trim();
	const from = environment.AUTH_EMAIL_FROM?.trim();
	if (!apiKey && !from) {
		return logToConsole ? createConsoleAuthEmailService() : undefined;
	}
	if (!apiKey || !from) {
		throw new Error('RESEND_API_KEY and AUTH_EMAIL_FROM must be configured together.');
	}

	const send = async (message: AuthEmailMessage) => {
		const response = await fetcher(resendEndpoint, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${apiKey}`,
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({
				from,
				to: [message.to],
				subject: message.subject,
				html: emailHtml(message),
				text: emailText(message)
			})
		});
		if (!response.ok) {
			throw new Error(`Resend rejected an authentication email with status ${response.status}.`);
		}
	};

	return {
		sendVerification: ({ to, url, copy }) => send({ to, url, ...copy }),
		sendPasswordReset: ({ to, url, copy }) => send({ to, url, ...copy })
	};
}
