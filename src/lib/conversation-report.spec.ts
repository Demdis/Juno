import { describe, expect, it } from 'vitest';
import { conversationReportPath, redactConversationReportLocatorPath } from './conversation-report';

describe('conversation report locators', () => {
	it('builds an encoded report path', () => {
		expect(
			conversationReportPath(
				'demo org',
				'conversation/name',
				'93e5f465-cff4-4ade-a602-7343781c9f50'
			)
		).toBe('/o/demo%20org/c/conversation%2Fname/reports/93e5f465-cff4-4ade-a602-7343781c9f50');
	});

	it('redacts report locators from request paths', () => {
		expect(
			redactConversationReportLocatorPath(
				'/o/demdis/c/demo/reports/93e5f465-cff4-4ade-a602-7343781c9f50?language=en'
			)
		).toBe('/o/demdis/c/demo/reports/[locator]?language=en');
	});
});
