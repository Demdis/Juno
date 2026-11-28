const tokenByteLength = 32;

const bytesToHex = (bytes: Uint8Array) =>
	Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

export const AMBASSADOR_INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const createAmbassadorInvitationToken = () => {
	const bytes = new Uint8Array(tokenByteLength);
	crypto.getRandomValues(bytes);
	return bytesToHex(bytes);
};

export const hashAmbassadorInvitationToken = async (token: string) => {
	const digest = new Uint8Array(
		await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
	);
	return bytesToHex(digest);
};
