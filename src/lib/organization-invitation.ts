// Invitation IDs are capabilities. Only redact the account invitation route, never bare IDs or
// ordinary invitation-related text. The boundary also permits paths embedded in error messages.
const redactPlainPath = (value: string) =>
	value.replace(
		/(^|https?:\/\/[^\s/"'<>]+|[\s"'`=(])(\/account\/invitations\/)[^\s/?#&"'`<>()]+/g,
		'$1$2[invitationId]'
	);

const destinationStructure = /^(?:\/|https?:\/\/)/i;
const encodedDestinationStructure = /^(?:%|https?%)/i;
const maxDestinationDepth = 16;
const maxEncodingDepth = 8;

const redactDestinations = (value: string, depth: number): string => {
	// Decode each known destination only until its own URL structure is visible. Further escapes
	// belong to its path/query components, especially nested authentication destinations.
	const redacted = value.replace(
		/([?&](?:redirectTo|callbackURL)=)([^&#\s"'<>]*)/g,
		(match, prefix: string, target: string) => {
			if (depth >= maxDestinationDepth) return `${prefix}[invitationId]`;
			let decoded = target;
			let encodings = 0;
			while (!destinationStructure.test(decoded)) {
				if (!encodedDestinationStructure.test(decoded)) return match;
				if (encodings >= maxEncodingDepth) return `${prefix}[invitationId]`;
				let next: string;
				try {
					next = decodeURIComponent(decoded);
				} catch {
					// A malformed destination may hide an encoded capability. Fail closed, but leave
					// unrelated malformed text alone when it has no encoded URL/path prefix.
					return /^(?:%(?:25)*2f|https?%(?:25)*3a)/i.test(decoded)
						? `${prefix}[invitationId]`
						: match;
				}
				if (next === decoded) return match;
				decoded = next;
				encodings += 1;
			}
			let safe = redactDestinations(decoded, depth + 1);
			if (safe === decoded) return match;
			for (let index = 0; index < encodings; index += 1) safe = encodeURIComponent(safe);
			return `${prefix}${safe}`;
		}
	);
	return redactPlainPath(redacted);
};

/** Redact telemetry only; never use this value for routing or authorization. */
export const redactOrganizationInvitationPath = (value: string): string =>
	redactDestinations(value, 0);
