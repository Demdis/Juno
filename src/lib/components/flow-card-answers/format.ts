import type { FlowCardAnswerDistributionItem } from '$lib/conversation-flow/answer-summary';
import * as m from '$lib/paraglide/messages';
import { getLocale } from '$lib/paraglide/runtime';

const percentFormat = () =>
	new Intl.NumberFormat(getLocale(), { style: 'percent', maximumFractionDigits: 0 });

export const formatPercent = (share: number) => {
	if (share > 0 && share < 0.01) return `<${percentFormat().format(0.01)}`;
	return percentFormat().format(Math.round(share * 100) / 100);
};

export const formatDecimal = (value: number) =>
	new Intl.NumberFormat(getLocale(), { maximumFractionDigits: 1 }).format(value);

const agreementLabels: Record<string, () => string> = {
	agree: m.conversation_action_agree,
	disagree: m.conversation_action_disagree,
	skip: m.conversation_action_skip
};

/** Organization-authored labels win; platform labels cover agreement values and default "Other". */
export const distributionItemLabel = (item: FlowCardAnswerDistributionItem) =>
	item.label ??
	(item.key === 'other'
		? m.conversation_admin_answers_other()
		: (agreementLabels[item.key]?.() ?? item.key));
