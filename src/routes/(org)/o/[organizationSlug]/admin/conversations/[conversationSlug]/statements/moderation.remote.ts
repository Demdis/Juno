import { command, getRequestEvent } from '$app/server';
import {
	moderateStatementForRequest,
	statementModerationInput
} from './statement-moderation.server';

export const moderateStatement = command(statementModerationInput, async (input) =>
	moderateStatementForRequest(getRequestEvent(), input)
);
