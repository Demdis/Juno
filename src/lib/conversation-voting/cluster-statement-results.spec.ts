import { describe, expect, it } from 'vitest';
import {
	assembleClusterStatementResults,
	clusterStatementResultsAreEmpty,
	clusterStatementTextForLanguage
} from './cluster-statement-results';

const clusters = [
	{ id: 'B', label: 'Group B' },
	{ id: 'A', label: 'Group A' }
];

describe('assembleClusterStatementResults', () => {
	it('returns null without clusters', () => {
		expect(
			assembleClusterStatementResults({
				resultId: 'result_1',
				voteVersion: 12,
				generatedAt: '2026-08-20T12:00:00.000Z',
				clusters: [],
				metrics: [],
				aggregates: []
			})
		).toBeNull();
	});

	it('ranks consensus statements and attaches every group percentage', () => {
		const results = assembleClusterStatementResults({
			resultId: 'result_1',
			voteVersion: 12,
			generatedAt: '2026-08-20T12:00:00.000Z',
			clusters,
			limit: 2,
			metrics: [
				{
					statementId: 's3',
					body: 'Polarizing',
					meanAgreementPercentage: 0.5,
					consensusPoints: 40,
					consensusRank: 1,
					polarizationMeasurement: 1.2
				},
				{
					statementId: 's2',
					body: 'Second consensus',
					meanAgreementPercentage: 0.71,
					consensusPoints: 18,
					consensusRank: 3,
					polarizationMeasurement: 0.2
				},
				{
					statementId: 's1',
					body: 'First consensus',
					meanAgreementPercentage: 0.88,
					consensusPoints: 22,
					consensusRank: 2,
					polarizationMeasurement: 0.1
				}
			],
			aggregates: [
				{
					clusterId: 'A',
					statementId: 's1',
					agreementPercentage: 0.9,
					clusterDefiningPosCoefficient: 0.1,
					clusterDefiningNegCoefficient: 0
				},
				{
					clusterId: 'B',
					statementId: 's1',
					agreementPercentage: 0.86,
					clusterDefiningPosCoefficient: 0.05,
					clusterDefiningNegCoefficient: 0
				}
			]
		});

		expect(results?.clusters.map((cluster) => cluster.id)).toEqual(['A', 'B']);
		expect(results?.consensusStatements.map((statement) => statement.statementId)).toEqual([
			's1',
			's2'
		]);
		expect(results?.consensusStatements[0]?.groups).toEqual([
			{ clusterId: 'A', label: 'Group A', percentage: 0.9 },
			{ clusterId: 'B', label: 'Group B', percentage: 0.86 }
		]);
		expect(results?.consensusStatements[1]?.groups[1]?.percentage).toBe(0);
	});

	it('picks unique group-defining statements by the strongest coefficient', () => {
		const results = assembleClusterStatementResults({
			resultId: 'result_1',
			voteVersion: 12,
			generatedAt: '2026-08-20T12:00:00.000Z',
			clusters,
			limit: 1,
			metrics: [
				{
					statementId: 'agree-a',
					body: 'A agrees',
					meanAgreementPercentage: 0.6,
					consensusPoints: 4,
					consensusRank: 1,
					polarizationMeasurement: 0.8
				},
				{
					statementId: 'disagree-b',
					body: 'B disagrees',
					meanAgreementPercentage: 0.4,
					consensusPoints: 2,
					consensusRank: 2,
					polarizationMeasurement: 0.9
				},
				{
					statementId: 'shared',
					body: 'Shared',
					meanAgreementPercentage: 0.5,
					consensusPoints: 3,
					consensusRank: 3,
					polarizationMeasurement: 0.7
				}
			],
			aggregates: [
				{
					clusterId: 'A',
					statementId: 'agree-a',
					agreementPercentage: 0.92,
					clusterDefiningPosCoefficient: 1.4,
					clusterDefiningNegCoefficient: 0.1
				},
				{
					clusterId: 'B',
					statementId: 'agree-a',
					agreementPercentage: 0.2,
					clusterDefiningPosCoefficient: 0.2,
					clusterDefiningNegCoefficient: 0.1
				},
				{
					clusterId: 'B',
					statementId: 'disagree-b',
					agreementPercentage: 0.12,
					clusterDefiningPosCoefficient: 0.1,
					clusterDefiningNegCoefficient: 1.8
				},
				{
					clusterId: 'A',
					statementId: 'shared',
					agreementPercentage: 0.7,
					clusterDefiningPosCoefficient: 0.9,
					clusterDefiningNegCoefficient: 0
				},
				{
					clusterId: 'B',
					statementId: 'shared',
					agreementPercentage: 0.65,
					clusterDefiningPosCoefficient: 0.8,
					clusterDefiningNegCoefficient: 0
				}
			]
		});

		expect(results?.groups[0]).toMatchObject({
			clusterId: 'A',
			statements: [{ statementId: 'agree-a', text: 'A agrees' }]
		});
		expect(results?.groups[1]).toMatchObject({
			clusterId: 'B',
			statements: [{ statementId: 'disagree-b', text: 'B disagrees' }]
		});
	});

	it('uses a positive skip coefficient when no agreement direction defines a group', () => {
		const results = assembleClusterStatementResults({
			resultId: 'result_1',
			voteVersion: 12,
			generatedAt: '2026-08-20T12:00:00.000Z',
			clusters,
			limit: 1,
			metrics: [
				{
					statementId: 'skipped-a',
					body: 'A skips this',
					meanAgreementPercentage: 0.5,
					consensusPoints: 2,
					consensusRank: 1,
					polarizationMeasurement: 0.8
				}
			],
			aggregates: [
				{
					clusterId: 'A',
					statementId: 'skipped-a',
					agreementPercentage: 0.5,
					skipPercentage: 0.5,
					clusterDefiningPosCoefficient: 0,
					clusterDefiningNegCoefficient: 0,
					clusterDefiningSkipCoefficient: 0.25
				},
				{
					clusterId: 'B',
					statementId: 'skipped-a',
					agreementPercentage: 0.5,
					skipPercentage: 0,
					clusterDefiningPosCoefficient: 0,
					clusterDefiningNegCoefficient: 0,
					clusterDefiningSkipCoefficient: 0
				}
			]
		});

		expect(results?.groups[0]).toMatchObject({
			clusterId: 'A',
			statements: [
				{
					statementId: 'skipped-a',
					skipPercentage: 0.5,
					skipCoefficient: 0.25,
					groups: [
						{ clusterId: 'A', skipPercentage: 0.5 },
						{ clusterId: 'B', skipPercentage: 0 }
					]
				}
			]
		});
	});

	it('reuses the only displayable statement rather than leaving a group empty', () => {
		const results = assembleClusterStatementResults({
			resultId: 'result_1',
			voteVersion: 12,
			generatedAt: '2026-08-20T12:00:00.000Z',
			clusters,
			limit: 1,
			metrics: [
				{
					statementId: 'shared',
					body: 'Shared contrast',
					meanAgreementPercentage: 0.5,
					consensusPoints: 3,
					consensusRank: 1,
					polarizationMeasurement: 0.7
				}
			],
			aggregates: [
				{
					clusterId: 'A',
					statementId: 'shared',
					agreementPercentage: 0.8,
					clusterDefiningPosCoefficient: 1,
					clusterDefiningNegCoefficient: 0
				},
				{
					clusterId: 'B',
					statementId: 'shared',
					agreementPercentage: 0.2,
					clusterDefiningPosCoefficient: 0,
					clusterDefiningNegCoefficient: 2
				}
			]
		});

		expect(results?.groups).toEqual([
			expect.objectContaining({
				clusterId: 'A',
				statements: [expect.objectContaining({ statementId: 'shared' })]
			}),
			expect.objectContaining({
				clusterId: 'B',
				statements: [expect.objectContaining({ statementId: 'shared' })]
			})
		]);
	});

	it('does not let unavailable statements consume a group display slot', () => {
		const results = assembleClusterStatementResults({
			resultId: 'result_1',
			voteVersion: 12,
			generatedAt: '2026-08-20T12:00:00.000Z',
			clusters: [{ id: 'A', label: 'Group A' }],
			limit: 1,
			metrics: [
				{
					statementId: 'published',
					body: 'Published statement',
					meanAgreementPercentage: 0.6,
					consensusPoints: 4,
					consensusRank: 1,
					polarizationMeasurement: 0.8
				}
			],
			aggregates: [
				{
					clusterId: 'A',
					statementId: 'unavailable',
					agreementPercentage: 0.95,
					clusterDefiningPosCoefficient: 2,
					clusterDefiningNegCoefficient: 0
				},
				{
					clusterId: 'A',
					statementId: 'published',
					agreementPercentage: 0.8,
					clusterDefiningPosCoefficient: 1,
					clusterDefiningNegCoefficient: 0
				}
			]
		});

		expect(results?.groups[0]?.statements).toEqual([
			expect.objectContaining({ statementId: 'published', text: 'Published statement' })
		]);
	});

	it('uses the selected statement translation with original-text fallback', () => {
		const statement = {
			text: 'Public transport should come first.',
			originalLanguage: 'en',
			translations: [
				{ language: 'sk', text: 'Verejná doprava by mala byť na prvom mieste.' },
				{ language: 'de', text: 'Der öffentliche Verkehr sollte Vorrang haben.' }
			]
		};
		expect(clusterStatementTextForLanguage(statement, 'sk-SK')).toBe(
			'Verejná doprava by mala byť na prvom mieste.'
		);
		expect(clusterStatementTextForLanguage(statement, 'fr')).toBe(
			'Public transport should come first.'
		);
	});

	it('treats empty assembled results as empty', () => {
		expect(
			clusterStatementResultsAreEmpty(
				assembleClusterStatementResults({
					resultId: 'result_1',
					voteVersion: 1,
					generatedAt: '2026-08-20T12:00:00.000Z',
					clusters,
					metrics: [],
					aggregates: []
				})
			)
		).toBe(true);
	});
});
