import type { PublicReportResult } from '$lib/public-report/contracts';

const clusters = [
	{ id: 'A', label: 'Group A', participantCount: 10, centerX: 0.58, centerY: -0.2 },
	{ id: 'B', label: 'Group B', participantCount: 8, centerX: -0.18, centerY: -0.62 },
	{ id: 'C', label: 'Group C', participantCount: 9, centerX: 0.38, centerY: 0.48 },
	{ id: 'D', label: 'Group D', participantCount: 9, centerX: -0.58, centerY: 0.24 }
];

const mapPoints = clusters.flatMap((cluster, clusterIndex) =>
	Array.from({ length: cluster.participantCount }, (_, pointIndex) => ({
		clusterId: cluster.id,
		x: cluster.centerX + ((pointIndex % 4) - 1.5) * 0.055,
		y: cluster.centerY + (Math.floor(pointIndex / 4) - 1) * 0.055 + clusterIndex * 0.004
	}))
);

const groupStats = (values: number[]) =>
	clusters.map((cluster, index) => ({
		clusterId: cluster.id,
		label: cluster.label,
		percentage: values[index] ?? 0
	}));

const statements = [
	'Communication is key, and public institutions should use language people understand.',
	'Residents need clearer explanations of how local government processes work.',
	'Public education should make participation easier, not more intimidating.',
	'People often do not understand what public servants can and cannot decide.',
	'Trust grows when institutions publish accurate, useful data.',
	'Political polarization makes constructive public work more difficult.'
];

export const publicReportFixture: PublicReportResult = {
	resultId: 'public-report-preview',
	voteVersion: 1392,
	generatedAt: '2026-08-20T15:00:00.000Z',
	summary: {
		participantCount: 36,
		participantsClustered: 36,
		voteCount: 1392,
		statementCount: 53,
		clusterCount: 4,
		startedAt: '2026-07-30T09:00:00.000Z',
		closedAt: null,
		lastVoteAt: '2026-08-20T14:30:00.000Z'
	},
	clusters,
	map: {
		points: mapPoints.slice(1),
		me: mapPoints[0] ?? null
	},
	statementResults: {
		resultId: 'public-report-preview',
		voteVersion: 1392,
		generatedAt: '2026-08-20T15:00:00.000Z',
		clusters: clusters.map(({ id, label }) => ({ id, label })),
		consensusStatements: [
			{
				statementId: 's1',
				text: statements[0]!,
				meanAgreementPercentage: 0.91,
				consensusPoints: 24,
				groups: groupStats([0.9, 0.86, 0.95, 0.92])
			},
			{
				statementId: 's2',
				text: statements[1]!,
				meanAgreementPercentage: 0.85,
				consensusPoints: 21,
				groups: groupStats([0.82, 0.81, 0.89, 0.88])
			},
			{
				statementId: 's3',
				text: statements[2]!,
				meanAgreementPercentage: 0.83,
				consensusPoints: 18,
				groups: groupStats([0.8, 0.78, 0.86, 0.87])
			}
		],
		groups: clusters.map((cluster, index) => ({
			clusterId: cluster.id,
			label: cluster.label,
			statements: [
				{
					statementId: `g-${cluster.id}-1`,
					text: statements[(index + 3) % statements.length]!,
					agreementPercentage: index === 1 ? 0.22 : 0.82,
					agreementCoefficient: index === 1 ? 0.2 : 1.4,
					disagreementCoefficient: index === 1 ? 1.5 : 0.25,
					groups: groupStats(
						[0.76, 0.31, 0.69, 0.8].map((value, i) =>
							i === index ? (index === 1 ? 0.22 : 0.88) : value
						)
					)
				},
				{
					statementId: `g-${cluster.id}-2`,
					text: statements[(index + 4) % statements.length]!,
					agreementPercentage: 0.74,
					agreementCoefficient: 1.1,
					disagreementCoefficient: 0.3,
					groups: groupStats([0.62, 0.58, 0.7, 0.65])
				}
			]
		}))
	},
	statements: statements.map((text, index) => ({
		statementId: `s${index + 1}`,
		text,
		originalLanguage: 'en',
		translations: [],
		statementNumber: index + 1,
		consensusRank: statements.length - index,
		overall: {
			agree: 26 + ((index * 3) % 9),
			disagree: 2 + ((index * 2) % 7),
			skip: index % 3
		},
		groups: clusters.map((cluster, clusterIndex) => ({
			clusterId: cluster.id,
			label: cluster.label,
			agree: Math.max(1, cluster.participantCount - ((index + clusterIndex) % 5)),
			disagree: (index + clusterIndex) % 4,
			skip: (index + clusterIndex) % 2
		}))
	}))
};
