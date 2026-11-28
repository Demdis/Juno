import { getDomain } from 'tldts';

export type ExactOriginRule = Readonly<{
	kind: 'exact';
	value: string;
	scheme: 'https' | 'http';
	hostname: string;
	port: string;
}>;

export type WildcardOriginRule = Readonly<{
	kind: 'wildcard';
	value: string;
	scheme: 'https';
	hostname: string;
	port: string;
}>;

export type OriginRule = ExactOriginRule | WildcardOriginRule;

export type OriginPolicy = Readonly<{
	mode: 'disabled' | 'allowlist' | 'anywhere';
	rules: readonly OriginRule[];
}>;

export type OriginPolicyInput =
	| Readonly<{ mode: 'disabled' | 'anywhere'; rules?: readonly never[] }>
	| Readonly<{ mode: 'allowlist'; rules: readonly (string | OriginRule)[] }>;

export type OriginPolicyMatch = Readonly<{
	allowed: boolean;
	origin: string | null;
	matchedBy: 'none' | 'anywhere' | 'wildcard' | 'exact';
	/** Host-provided identifiers are safe only when the effective policy contains this exact origin. */
	exactMatchEligible: boolean;
	matchedRule: OriginRule | null;
}>;

function isIpv4Hostname(hostname: string): boolean {
	const parts = hostname.split('.');
	return parts.length === 4 && parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255);
}

function isIpHostname(hostname: string): boolean {
	return isIpv4Hostname(hostname) || hostname.includes(':') || /^\[.*\]$/.test(hostname);
}

function isLoopbackHostname(hostname: string): boolean {
	if (hostname === 'localhost' || hostname.endsWith('.localhost')) return true;
	if (hostname === '::1' || hostname === '[::1]') return true;
	if (!isIpv4Hostname(hostname)) return false;
	return Number(hostname.split('.')[0]) === 127;
}

function assertOriginOnly(url: URL): void {
	if (url.username || url.password)
		throw new TypeError('Origin rules must not contain credentials');
	if (url.pathname !== '/' || url.search || url.hash) {
		throw new TypeError('Origin rules must not contain a path, query, or fragment');
	}
}

function parseExactOrigin(input: string): ExactOriginRule {
	let url: URL;
	try {
		url = new URL(input);
	} catch {
		throw new TypeError('Origin rule must be an absolute URL origin');
	}
	assertOriginOnly(url);
	if (url.hostname.endsWith('.') && !url.hostname.endsWith('].')) {
		url.hostname = url.hostname.slice(0, -1);
	}
	if (url.protocol !== 'https:' && url.protocol !== 'http:') {
		throw new TypeError('Origin rules must use HTTPS');
	}
	if (!url.hostname || url.origin === 'null') throw new TypeError('Opaque origins are not allowed');
	if (url.protocol === 'http:' && !isLoopbackHostname(url.hostname)) {
		throw new TypeError('HTTP origin rules are allowed only for loopback development hosts');
	}
	return Object.freeze({
		kind: 'exact',
		value: url.origin,
		scheme: url.protocol.slice(0, -1) as 'https' | 'http',
		hostname: url.hostname,
		port: url.port
	});
}

function isPublicSuffixCandidate(hostname: string): boolean {
	// Private suffixes matter too: *.github.io would trust unrelated tenants just as *.co.uk would.
	return getDomain(hostname, { allowPrivateDomains: true }) === null;
}

function parseWildcardOrigin(input: string): WildcardOriginRule {
	if (!/^https:\/\/\*\./i.test(input) || input.match(/\*/g)?.length !== 1) {
		throw new TypeError('Wildcard rules must use the form https://*.example.org');
	}
	const withoutWildcard = input.replace(/^https:\/\/\*\./i, 'https://wildcard.');
	const parsed = parseExactOrigin(withoutWildcard);
	const hostname = parsed.hostname.slice('wildcard.'.length);
	if (
		!parsed.hostname.startsWith('wildcard.') ||
		!hostname.includes('.') ||
		isIpHostname(hostname) ||
		hostname === 'localhost' ||
		hostname.endsWith('.localhost')
	) {
		throw new TypeError('Wildcard rules require a registrable DNS domain');
	}
	if (isPublicSuffixCandidate(hostname)) {
		throw new TypeError('Wildcard rules cannot target a public suffix');
	}
	const port = parsed.port ? `:${parsed.port}` : '';
	return Object.freeze({
		kind: 'wildcard',
		value: `https://*.${hostname}${port}`,
		scheme: 'https',
		hostname,
		port: parsed.port
	});
}

/** Parse and canonicalize one exact origin or controlled HTTPS subdomain wildcard. */
export function parseOriginRule(input: string): OriginRule {
	const value = input.trim();
	if (!value || value === 'null') throw new TypeError('An origin rule is required');
	if (value.includes('*')) return parseWildcardOrigin(value);
	return parseExactOrigin(value);
}

/** Canonicalize a policy, remove duplicate rules, and reject rules on non-allowlist modes. */
export function normalizeOriginPolicy(input: OriginPolicyInput): OriginPolicy {
	if (input.mode !== 'allowlist') {
		if (input.rules?.length)
			throw new TypeError(`${input.mode} policies cannot contain origin rules`);
		return Object.freeze({ mode: input.mode, rules: Object.freeze([]) });
	}
	const byValue = new Map<string, OriginRule>();
	for (const candidate of input.rules) {
		const rule =
			typeof candidate === 'string' ? parseOriginRule(candidate) : parseOriginRule(candidate.value);
		byValue.set(rule.value, rule);
	}
	if (byValue.size === 0) return Object.freeze({ mode: 'disabled', rules: Object.freeze([]) });
	return Object.freeze({
		mode: 'allowlist',
		rules: Object.freeze([...byValue.values()].sort((a, b) => a.value.localeCompare(b.value)))
	});
}

function normalizedOrigin(input: string | URL): ExactOriginRule | null {
	try {
		return parseExactOrigin(typeof input === 'string' ? input : input.origin);
	} catch {
		return null;
	}
}

/** Match a browser origin. Wildcards match proper subdomains only, never their apex or siblings. */
export function originRuleMatches(rule: OriginRule, origin: string | URL): boolean {
	const candidate = normalizedOrigin(origin);
	if (!candidate) return false;
	if (rule.kind === 'exact') return candidate.value === rule.value;
	return (
		candidate.scheme === rule.scheme &&
		candidate.port === rule.port &&
		candidate.hostname.endsWith(`.${rule.hostname}`) &&
		candidate.hostname !== rule.hostname
	);
}

/** Evaluate an origin and expose whether exact-origin-only host identifiers may be accepted. */
export function matchOriginPolicy(policy: OriginPolicy, origin: string | URL): OriginPolicyMatch {
	const candidate = normalizedOrigin(origin);
	if (!candidate || policy.mode === 'disabled') {
		return {
			allowed: false,
			origin: candidate?.value ?? null,
			matchedBy: 'none',
			exactMatchEligible: false,
			matchedRule: null
		};
	}
	if (policy.mode === 'anywhere') {
		return {
			allowed: true,
			origin: candidate.value,
			matchedBy: 'anywhere',
			exactMatchEligible: false,
			matchedRule: null
		};
	}
	const exact = policy.rules.find(
		(rule) => rule.kind === 'exact' && originRuleMatches(rule, candidate.value)
	);
	if (exact) {
		return {
			allowed: true,
			origin: candidate.value,
			matchedBy: 'exact',
			exactMatchEligible: true,
			matchedRule: exact
		};
	}
	const wildcard = policy.rules.find(
		(rule) => rule.kind === 'wildcard' && originRuleMatches(rule, candidate.value)
	);
	return wildcard
		? {
				allowed: true,
				origin: candidate.value,
				matchedBy: 'wildcard',
				exactMatchEligible: false,
				matchedRule: wildcard
			}
		: {
				allowed: false,
				origin: candidate.value,
				matchedBy: 'none',
				exactMatchEligible: false,
				matchedRule: null
			};
}

function intersectRules(left: OriginRule, right: OriginRule): OriginRule | null {
	if (left.kind === 'exact') return originRuleMatches(right, left.value) ? left : null;
	if (right.kind === 'exact') return originRuleMatches(left, right.value) ? right : null;
	if (left.port !== right.port) return null;
	if (left.hostname === right.hostname) return left;
	if (left.hostname.endsWith(`.${right.hostname}`)) return left;
	if (right.hostname.endsWith(`.${left.hostname}`)) return right;
	return null;
}

/** Intersect organization and placement policies. A placement can only narrow organization policy. */
export function intersectOriginPolicies(
	organization: OriginPolicy,
	placement: OriginPolicy
): OriginPolicy {
	if (organization.mode === 'disabled' || placement.mode === 'disabled') {
		return normalizeOriginPolicy({ mode: 'disabled' });
	}
	if (organization.mode === 'anywhere') return placement;
	if (placement.mode === 'anywhere') return organization;
	const rules: OriginRule[] = [];
	for (const organizationRule of organization.rules) {
		for (const placementRule of placement.rules) {
			const intersection = intersectRules(organizationRule, placementRule);
			if (intersection) rules.push(intersection);
		}
	}
	return normalizeOriginPolicy({ mode: 'allowlist', rules });
}

/** Serialize the value for a CSP frame-ancestors directive (without the directive name). */
export function serializeFrameAncestors(policy: OriginPolicy): string {
	if (policy.mode === 'disabled') return "'none'";
	if (policy.mode === 'anywhere') return 'https:';
	return policy.rules.map((rule) => rule.value).join(' ') || "'none'";
}

/** Intersect two policies and serialize their effective CSP frame-ancestors value. */
export function effectiveFrameAncestors(
	organization: OriginPolicy,
	placement: OriginPolicy
): string {
	return serializeFrameAncestors(intersectOriginPolicies(organization, placement));
}
