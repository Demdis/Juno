import type { ConversationClusterMapPoint } from '$lib/conversation-voting/contracts';
import type { PublicReportVoteBreakdown } from './contracts';

interface StoredMapPoint extends ConversationClusterMapPoint {
	participantId: string;
}

const publicPoint = ({ clusterId, x, y }: StoredMapPoint): ConversationClusterMapPoint => ({
	clusterId,
	x: Number(x),
	y: Number(y)
});

export function createPublicReportMap(
	points: readonly StoredMapPoint[],
	participantId: string
): { points: ConversationClusterMapPoint[]; me: ConversationClusterMapPoint | null } {
	const me = points.find((point) => point.participantId === participantId);
	return {
		points: points.filter((point) => point.participantId !== participantId).map(publicPoint),
		me: me ? publicPoint(me) : null
	};
}

export function createUnpersonalizedPublicReportMap(points: readonly StoredMapPoint[]): {
	points: ConversationClusterMapPoint[];
	me: null;
} {
	return { points: points.map(publicPoint), me: null };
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
