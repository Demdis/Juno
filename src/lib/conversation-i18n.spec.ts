import { describe, expect, it } from 'vitest';
import actionsEn from '../../messages/conversation/actions/en.json';
import actionsCs from '../../messages/conversation/actions/cs.json';
import actionsSk from '../../messages/conversation/actions/sk.json';
import actionsPl from '../../messages/conversation/actions/pl.json';
import actionsHu from '../../messages/conversation/actions/hu.json';
import clusteringEn from '../../messages/conversation/clustering/en.json';
import clusteringCs from '../../messages/conversation/clustering/cs.json';
import clusteringSk from '../../messages/conversation/clustering/sk.json';
import clusteringPl from '../../messages/conversation/clustering/pl.json';
import clusteringHu from '../../messages/conversation/clustering/hu.json';
import statementCardEn from '../../messages/conversation/cluster-statement-card/en.json';
import statementCardCs from '../../messages/conversation/cluster-statement-card/cs.json';
import statementCardSk from '../../messages/conversation/cluster-statement-card/sk.json';
import statementCardPl from '../../messages/conversation/cluster-statement-card/pl.json';
import statementCardHu from '../../messages/conversation/cluster-statement-card/hu.json';
import publicReportEn from '../../messages/conversation/public-report/en.json';
import publicReportCs from '../../messages/conversation/public-report/cs.json';
import publicReportSk from '../../messages/conversation/public-report/sk.json';
import publicReportPl from '../../messages/conversation/public-report/pl.json';
import publicReportHu from '../../messages/conversation/public-report/hu.json';
import analysisEn from '../../messages/conversation/analysis/en.json';
import analysisCs from '../../messages/conversation/analysis/cs.json';
import analysisSk from '../../messages/conversation/analysis/sk.json';
import analysisPl from '../../messages/conversation/analysis/pl.json';
import analysisHu from '../../messages/conversation/analysis/hu.json';
import exportEn from '../../messages/conversation/export/en.json';
import exportCs from '../../messages/conversation/export/cs.json';
import exportSk from '../../messages/conversation/export/sk.json';
import exportPl from '../../messages/conversation/export/pl.json';
import exportHu from '../../messages/conversation/export/hu.json';
import exportOptionsEn from '../../messages/conversation/export-options/en.json';
import exportOptionsCs from '../../messages/conversation/export-options/cs.json';
import exportOptionsSk from '../../messages/conversation/export-options/sk.json';
import exportOptionsPl from '../../messages/conversation/export-options/pl.json';
import exportOptionsHu from '../../messages/conversation/export-options/hu.json';
import formsEn from '../../messages/conversation/forms/en.json';
import formsCs from '../../messages/conversation/forms/cs.json';
import formsSk from '../../messages/conversation/forms/sk.json';
import formsPl from '../../messages/conversation/forms/pl.json';
import formsHu from '../../messages/conversation/forms/hu.json';
import resultsEn from '../../messages/conversation/results/en.json';
import resultsCs from '../../messages/conversation/results/cs.json';
import resultsSk from '../../messages/conversation/results/sk.json';
import resultsPl from '../../messages/conversation/results/pl.json';
import resultsHu from '../../messages/conversation/results/hu.json';
import statementsEn from '../../messages/conversation/statements/en.json';
import statementsCs from '../../messages/conversation/statements/cs.json';
import statementsSk from '../../messages/conversation/statements/sk.json';
import statementsPl from '../../messages/conversation/statements/pl.json';
import statementsHu from '../../messages/conversation/statements/hu.json';

const domains = [
	[actionsEn, actionsCs, actionsSk, actionsPl, actionsHu],
	[clusteringEn, clusteringCs, clusteringSk, clusteringPl, clusteringHu],
	[statementCardEn, statementCardCs, statementCardSk, statementCardPl, statementCardHu],
	[publicReportEn, publicReportCs, publicReportSk, publicReportPl, publicReportHu],
	[analysisEn, analysisCs, analysisSk, analysisPl, analysisHu],
	[exportEn, exportCs, exportSk, exportPl, exportHu],
	[exportOptionsEn, exportOptionsCs, exportOptionsSk, exportOptionsPl, exportOptionsHu],
	[formsEn, formsCs, formsSk, formsPl, formsHu],
	[resultsEn, resultsCs, resultsSk, resultsPl, resultsHu],
	[statementsEn, statementsCs, statementsSk, statementsPl, statementsHu]
];

const messageKeys = (messages: Record<string, unknown>) =>
	Object.keys(messages)
		.filter((key) => key !== '$schema')
		.sort();

describe('participant conversation translations', () => {
	it('defines the same messages in every supported locale', () => {
		for (const [english, ...translations] of domains) {
			for (const translation of translations) {
				expect(messageKeys(translation)).toEqual(messageKeys(english));
			}
		}
	});

	it('keeps conversation messages split into focused domains', () => {
		expect(domains).toHaveLength(10);
		for (const [english] of domains) expect(messageKeys(english).length).toBeLessThan(40);
	});
});
