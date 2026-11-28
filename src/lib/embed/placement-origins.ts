import { parseOriginRule } from './origin-rules';

/** Placement saves require explicit exact HTTPS origins, never inherited/unrestricted defaults. */
export function normalizePlacementOrigins(input: readonly string[] | null | undefined): string[] {
	if (!Array.isArray(input) || !input.length) throw new TypeError('Allowed domains are required');
	return [
		...new Set(
			input.map((candidate) => {
				if (typeof candidate !== 'string') throw new TypeError('Invalid domain');
				const value = candidate.trim();
				// Reject URL parser repairs (backslashes, whitespace, empty query/fragment, dot paths).
				if (!value || value === 'null' || /[\\\s?#@*]/.test(value))
					throw new TypeError('Invalid domain');
				const absolute = /^https:\/\//i.test(value) ? value : `https://${value}`;
				if (!/^https:\/\/[^/]+\/?$/i.test(absolute))
					throw new TypeError('Enter an HTTPS origin only');
				const rule = parseOriginRule(absolute);
				if (rule.kind !== 'exact' || rule.scheme !== 'https')
					throw new TypeError('Exact HTTPS origins are required');
				if (
					!rule.hostname.startsWith('[') &&
					(rule.hostname.length > 253 ||
						!rule.hostname
							.split('.')
							.every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label)))
				)
					throw new TypeError('Invalid domain hostname');
				return rule.value;
			})
		)
	].sort();
}

/** Legacy configurations stay readable, but cannot be silently rewritten or activated. */
export function hasPlacementDomains(input: readonly string[] | null | undefined): boolean {
	try {
		normalizePlacementOrigins(input);
		return true;
	} catch {
		return false;
	}
}
