import { command, getRequestEvent } from '$app/server';
import { cardSubmissionSchema } from '$lib/conversation-voting/schemas';
import {
	embedLocatorSchema,
	externalSubjectSchema,
	initializeMessageSchema
} from '$lib/embed/messages';
import {
	initializeConversationEmbed,
	refreshConversationEmbed,
	submitConversationEmbedCard
} from '$lib/server/conversation-embed-runtime';
import { z } from 'zod';

const exactOriginSchema = z.url().refine((value) => {
	try {
		const url = new URL(value);
		return (url.protocol === 'https:' || url.protocol === 'http:') && url.origin === value;
	} catch {
		return false;
	}
}, 'An exact HTTP(S) origin is required');

const slugSchema = z
	.string()
	.min(1)
	.max(100)
	.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const runtimeLocatorSchema = z.strictObject({
	organizationSlug: slugSchema,
	conversationSlug: slugSchema,
	embedLocator: embedLocatorSchema,
	parentOrigin: exactOriginSchema
});
const credentialSchema = initializeMessageSchema.shape.payload.shape.resumeCredential.unwrap();

const initializeSchema = runtimeLocatorSchema
	.extend({
		locale: initializeMessageSchema.shape.payload.shape.locale.optional(),
		resumeCredential: credentialSchema.optional(),
		externalSubject: externalSubjectSchema.optional()
	})
	.strict();
const resumeSchema = runtimeLocatorSchema.extend({ resumeCredential: credentialSchema }).strict();
const submissionSchema = resumeSchema.extend({ submission: cardSubmissionSchema }).strict();

export const initializeEmbed = command(initializeSchema, (input) =>
	initializeConversationEmbed(getRequestEvent(), input)
);
export const refreshEmbed = command(resumeSchema, (input) =>
	refreshConversationEmbed(getRequestEvent(), input)
);
export const submitEmbedCard = command(submissionSchema, ({ submission, ...input }) =>
	submitConversationEmbedCard(getRequestEvent(), { ...input, submission })
);
