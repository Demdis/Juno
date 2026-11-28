import {
	intersectOriginPolicies,
	matchOriginPolicy,
	normalizeOriginPolicy,
	serializeFrameAncestors,
	type OriginPolicy
} from './origin-rules';

export const parseOriginLines = (value: FormDataEntryValue | null): string[] =>
	String(value ?? '')
		.split(/\r?\n/)
		.map((line) => line.trim())
		.filter(Boolean);

const policyFromStored = (
	mode: 'disabled' | 'allowlist' | 'anywhere',
	rules: readonly string[]
): OriginPolicy =>
	mode === 'allowlist' ? normalizeOriginPolicy({ mode, rules }) : normalizeOriginPolicy({ mode });

export type EmbedOriginSummary = {
	organization: string;
	host: string;
	placement: string;
	effective: string;
	hostIdentityEligibleOrigins: string[];
};

export const summarizeEmbedOrigins = (input: {
	policy: { mode: 'disabled' | 'allowlist' | 'anywhere'; originRules: string[] } | null;
	host: {
		status: 'active' | 'disabled';
		identityMode: 'juno_anonymous' | 'host_provided';
		exactOrigins: string[];
	} | null;
	placementRules: string[] | null;
}): EmbedOriginSummary => {
	const organization = input.policy
		? policyFromStored(input.policy.mode, input.policy.originRules)
		: normalizeOriginPolicy({ mode: 'disabled' });
	const placement = input.placementRules
		? normalizeOriginPolicy({ mode: 'allowlist', rules: input.placementRules })
		: normalizeOriginPolicy({ mode: 'anywhere' });
	const host =
		input.host && input.host.status === 'active'
			? normalizeOriginPolicy({ mode: 'allowlist', rules: input.host.exactOrigins })
			: input.host
				? normalizeOriginPolicy({ mode: 'disabled' })
				: normalizeOriginPolicy({ mode: 'anywhere' });
	const effective = intersectOriginPolicies(intersectOriginPolicies(organization, placement), host);
	const eligible =
		input.host?.status === 'active' && input.host.identityMode === 'host_provided'
			? input.host.exactOrigins.filter((origin) => {
					const organizationMatch = matchOriginPolicy(organization, origin);
					const placementMatch = matchOriginPolicy(placement, origin);
					return (
						matchOriginPolicy(effective, origin).allowed &&
						organizationMatch.matchedBy === 'exact' &&
						placementMatch.matchedBy !== 'wildcard'
					);
				})
			: [];
	return {
		organization: serializeFrameAncestors(organization),
		host: serializeFrameAncestors(host),
		placement: serializeFrameAncestors(placement),
		effective: serializeFrameAncestors(effective),
		hostIdentityEligibleOrigins: eligible
	};
};

const escapeAttribute = (value: string) =>
	value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

export const buildEmbedLoaderMarkup = (input: {
	baseUrl: string;
	organizationSlug: string;
	conversationSlug: string;
	locator: string;
}) =>
	`<script src="${escapeAttribute(input.baseUrl.replace(/\/$/, ''))}/embed/v2.js" data-juno-organization="${escapeAttribute(input.organizationSlug)}" data-juno-conversation="${escapeAttribute(input.conversationSlug)}" data-juno-embed="${escapeAttribute(input.locator)}" async></script>`;
