import { readFileSync } from 'node:fs';
import { and, eq, inArray } from 'drizzle-orm';
import { afterEach, describe, expect, it } from 'vitest';
import { createOrganizationDb } from './db/organization/client';
import {
	conversations,
	organizationEvents,
	organizationState,
	statements,
	statementTranslations
} from './db/organization/schema';
import { translateMissingStatementLanguages } from './statement-translations';
import { createTextTranslationService, type TextTranslationProvider } from './text-translation';

const connectionStringFromDevVars = () => {
	try {
		for (const line of readFileSync('.dev.vars', 'utf8').split('\n')) {
			const match = line.match(/^ORGANIZATION_DATABASE_URL\s*=\s*(.*)$/);
			if (!match) continue;
			return match[1].trim().replace(/^['"]|['"]$/g, '');
		}
	} catch {
		return undefined;
	}
	return undefined;
};

const connectionString = process.env.ORGANIZATION_DATABASE_URL ?? connectionStringFromDevVars();
const organizationId = 'org_translation_spec';
const conversationId = 'conversation_translation_spec';

const createDatabase = async () => {
	if (!connectionString) {
		throw new Error(
			'ORGANIZATION_DATABASE_URL is required for statement translation tests. Start Postgres with `pnpm db:up`.'
		);
	}
	const database = createOrganizationDb(connectionString);
	await database.insert(organizationState).values({ organizationId }).onConflictDoNothing();
	await database
		.insert(conversations)
		.values({
			id: conversationId,
			organizationId,
			slug: 'translation-spec',
			title: 'Spec',
			defaultLanguage: 'sk',
			additionalLanguages: ['cs', 'en']
		})
		.onConflictDoNothing();
	return database;
};

// Organization events are append-only, so each run uses fresh statement ids and
// only the deletable rows are cleaned up. Event assertions filter by subject.
const createdStatementIds: string[] = [];

const createStatement = async (
	database: ReturnType<typeof createOrganizationDb>,
	body: string,
	originalLanguage = 'sk'
) => {
	const id = `stmt-translation-${crypto.randomUUID()}`;
	createdStatementIds.push(id);
	await database.insert(statements).values({
		id,
		organizationId,
		conversationId,
		body,
		originalLanguage,
		status: 'draft'
	});
	return id;
};

afterEach(async () => {
	if (!connectionString || createdStatementIds.length === 0) return;
	const database = createOrganizationDb(connectionString);
	const ids = createdStatementIds.splice(0);
	await database
		.delete(statementTranslations)
		.where(inArray(statementTranslations.statementId, ids));
	await database.delete(statements).where(inArray(statements.id, ids));
});

const tagProvider = (detected: string): TextTranslationProvider => ({
	async detectLanguage() {
		return detected;
	},
	async translateText({ text, targetLanguages }) {
		return targetLanguages.map((language) => ({ language, text: `[${language}] ${text}` }));
	}
});

const storedTranslations = async (
	database: ReturnType<typeof createOrganizationDb>,
	statementId: string
) =>
	(
		await database
			.select({ language: statementTranslations.language, body: statementTranslations.body })
			.from(statementTranslations)
			.where(
				and(
					eq(statementTranslations.organizationId, organizationId),
					eq(statementTranslations.statementId, statementId)
				)
			)
	).sort((left, right) => left.language.localeCompare(right.language));

describe.skipIf(!connectionString)('translateMissingStatementLanguages', () => {
	it('fills missing languages without overwriting a manual translation', async () => {
		const database = await createDatabase();
		const id = await createStatement(database, 'Viac zelene v meste.');
		await database.insert(statementTranslations).values({
			id: crypto.randomUUID(),
			organizationId,
			conversationId,
			statementId: id,
			language: 'cs',
			label: 'čeština',
			body: 'Ruční překlad.'
		});

		const added = await translateMissingStatementLanguages(
			database,
			createTextTranslationService(tagProvider('sk')),
			{ organizationId, conversationId, statementId: id }
		);

		expect(added).toEqual(['en']);
		expect(await storedTranslations(database, id)).toEqual([
			{ language: 'cs', body: 'Ruční překlad.' },
			{ language: 'en', body: '[en] Viac zelene v meste.' }
		]);
		const events = await database
			.select({ eventType: organizationEvents.eventType, actorType: organizationEvents.actorType })
			.from(organizationEvents)
			.where(eq(organizationEvents.subjectId, id));
		expect(events).toEqual([{ eventType: 'statement.translation.saved', actorType: 'system' }]);
	});

	it('corrects a participant statement language detected in the background', async () => {
		const database = await createDatabase();
		const id = await createStatement(database, 'More greenery in the city.');

		const added = await translateMissingStatementLanguages(
			database,
			createTextTranslationService(tagProvider('en')),
			{ organizationId, conversationId, statementId: id, detectLanguage: true }
		);

		expect(added).toEqual(['sk', 'cs']);
		const [statement] = await database
			.select({ originalLanguage: statements.originalLanguage })
			.from(statements)
			.where(eq(statements.id, id));
		expect(statement.originalLanguage).toBe('en');
		expect((await storedTranslations(database, id)).map((row) => row.language)).toEqual([
			'cs',
			'sk'
		]);
	});

	it('leaves the statement untouched when the provider fails', async () => {
		const database = await createDatabase();
		const id = await createStatement(database, 'Viac zelene v meste.');
		const errors: unknown[] = [];

		const added = await translateMissingStatementLanguages(
			database,
			createTextTranslationService(
				{
					async detectLanguage() {
						throw new Error('timeout');
					},
					async translateText() {
						throw new Error('timeout');
					}
				},
				{ onError: (cause) => errors.push(cause) }
			),
			{ organizationId, conversationId, statementId: id, detectLanguage: true }
		);

		expect(added).toEqual([]);
		expect(errors).toHaveLength(1);
		expect(await storedTranslations(database, id)).toEqual([]);
	});
});
