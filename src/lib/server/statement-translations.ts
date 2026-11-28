import type { OrganizationDb } from '$lib/server/db/organization/client';
import {
	conversations,
	statements,
	statementTranslations
} from '$lib/server/db/organization/schema';
import { getLanguageDisplayName } from '$lib/language-preference';
import { createOrganizationEventInsert } from '$lib/server/organization-events';
import type { TextTranslationService } from '$lib/server/text-translation';
import { and, eq } from 'drizzle-orm';

/**
 * Machine-translates a statement into every configured conversation language that has no
 * translation yet. Existing (including manually entered) translations are never overwritten.
 * Provider failures are reported by the translation service and leave the statement unchanged.
 */
export const translateMissingStatementLanguages = async (
	database: OrganizationDb,
	service: TextTranslationService,
	input: {
		organizationId: string;
		conversationId: string;
		statementId: string;
		/** Participant statements are stored with the conversation default; correct it here. */
		detectLanguage?: boolean;
	}
): Promise<string[]> => {
	const scope = and(
		eq(statements.organizationId, input.organizationId),
		eq(statements.conversationId, input.conversationId),
		eq(statements.id, input.statementId)
	);
	const [statement] = await database
		.select({
			body: statements.body,
			originalLanguage: statements.originalLanguage,
			defaultLanguage: conversations.defaultLanguage,
			additionalLanguages: conversations.additionalLanguages
		})
		.from(statements)
		.innerJoin(
			conversations,
			and(
				eq(conversations.organizationId, statements.organizationId),
				eq(conversations.id, statements.conversationId)
			)
		)
		.where(scope)
		.limit(1);
	if (!statement) return [];

	const existingLanguages = async () =>
		new Set(
			(
				await database
					.select({ language: statementTranslations.language })
					.from(statementTranslations)
					.where(
						and(
							eq(statementTranslations.organizationId, input.organizationId),
							eq(statementTranslations.conversationId, input.conversationId),
							eq(statementTranslations.statementId, input.statementId)
						)
					)
			).map((row) => row.language.toLowerCase())
		);

	const before = await existingLanguages();
	const targets = [statement.defaultLanguage, ...statement.additionalLanguages].filter(
		(language) => !before.has(language.toLowerCase())
	);
	const prepared = await service.prepareText({
		text: statement.body,
		fallbackLanguage: statement.originalLanguage,
		targetLanguages: targets,
		detectLanguage: input.detectLanguage ?? false
	});
	const languageChanged =
		prepared.originalLanguage.toLowerCase() !== statement.originalLanguage.toLowerCase();

	// An administrator may have saved a translation while the provider was running.
	const current = await existingLanguages();
	const additions = prepared.translations.filter(
		(translation) => !current.has(translation.language.toLowerCase())
	);
	if (additions.length === 0 && !languageChanged) return [];

	const occurredAt = new Date();
	const languageUpdate = database
		.update(statements)
		.set({ originalLanguage: prepared.originalLanguage })
		.where(and(scope, eq(statements.originalLanguage, statement.originalLanguage)));
	const translationWrites = additions.flatMap((translation) => [
		database
			.insert(statementTranslations)
			.values({
				id: crypto.randomUUID(),
				organizationId: input.organizationId,
				conversationId: input.conversationId,
				statementId: input.statementId,
				language: translation.language,
				label: getLanguageDisplayName(translation.language, translation.language),
				body: translation.text,
				createdAt: occurredAt
			})
			.onConflictDoNothing(),
		createOrganizationEventInsert(database, {
			organizationId: input.organizationId,
			conversationId: input.conversationId,
			actorType: 'system',
			actorId: null,
			eventType: 'statement.translation.saved',
			subjectType: 'statement',
			subjectId: input.statementId,
			data: {
				statementTranslation: {
					language: translation.language,
					bodyBefore: null,
					bodyAfter: translation.text
				}
			},
			occurredAt
		})
	]);
	if (languageChanged) await database.batch([languageUpdate, ...translationWrites]);
	else {
		const [first, ...rest] = translationWrites;
		await database.batch([first, ...rest]);
	}
	return additions.map((translation) => translation.language);
};
