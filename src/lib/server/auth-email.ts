import { dev } from '$app/environment';
import { renderAuthEmailHtml, renderAuthEmailText } from '$lib/auth-email-template';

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
	/** Absent for console-only development delivery: invitation links must never be logged. */
	sendOrganizationInvitation?(input: AuthEmailInput): Promise<void>;
}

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
				html: renderAuthEmailHtml(message),
				text: renderAuthEmailText(message)
			})
		});
		if (!response.ok) {
			throw new Error(`Resend rejected an authentication email with status ${response.status}.`);
		}
	};

	return {
		sendVerification: ({ to, url, copy }) => send({ to, url, ...copy }),
		sendPasswordReset: ({ to, url, copy }) => send({ to, url, ...copy }),
		sendOrganizationInvitation: ({ to, url, copy }) => send({ to, url, ...copy })
	};
}
