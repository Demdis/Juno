import type { ConversationClusterMapPoint } from '$lib/conversation-voting/contracts';
import type { PublicReportVoteBreakdown } from './contracts';

interface StoredMapPoint extends ConversationClusterMapPoint {
	participantId: string;
}

export function createPublicReportMap(
	points: readonly StoredMapPoint[],
	participantId: string
): { points: ConversationClusterMapPoint[]; me: ConversationClusterMapPoint | null } {
	const me = points.find((point) => point.participantId === participantId);
	return {
		points: points
			.filter((point) => point.participantId !== participantId)
			.map(({ clusterId, x, y }) => ({ clusterId, x: Number(x), y: Number(y) })),
		me: me ? { clusterId: me.clusterId, x: Number(me.x), y: Number(me.y) } : null
	};
}

export function publicReportVotePercentages(breakdown: PublicReportVoteBreakdown) {
	const total = breakdown.agree + breakdown.disagree + breakdown.skip;
	if (total === 0) return { agree: 0, disagree: 0, skip: 0 };
	return {
		agree: breakdown.agree / total,
		disagree: breakdown.disagree / total,
		skip: breakdown.skip / total
	};
}
