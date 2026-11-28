import { detectRasterImageContentType } from './image-content-type';

export const CONVERSATION_COVER_IMAGE_MAX_BYTES = 2 * 1024 * 1024;

const versionPattern = /^[0-9a-f-]{36}$/;

export type ConversationCoverImageError =
	'cover-action-invalid' | 'cover-required' | 'cover-too-large' | 'cover-type-invalid';

export const conversationCoverImagePath = (
	organizationSlug: string,
	conversationSlug: string,
	version: string
) =>
	`/o/${encodeURIComponent(organizationSlug)}/c/${encodeURIComponent(conversationSlug)}/cover/${version}`;

export const conversationCoverImageObjectKey = (
	organizationId: string,
	conversationId: string,
	version: string
) => `conversation-covers/${organizationId}/${conversationId}/${version}`;

export const getManagedConversationCoverImageKey = (
	organizationId: string,
	conversationId: string,
	organizationSlug: string,
	conversationSlug: string,
	coverImage: string | null
) => {
	if (!coverImage) return null;
	const prefix = conversationCoverImagePath(organizationSlug, conversationSlug, '');
	if (!coverImage.startsWith(prefix)) return null;
	const version = coverImage.slice(prefix.length);
	return versionPattern.test(version)
		? conversationCoverImageObjectKey(organizationId, conversationId, version)
		: null;
};

export { detectRasterImageContentType as detectConversationCoverImageContentType };

export const prepareConversationCoverImageUpload = async (file: File) => {
	const bytes = new Uint8Array(await file.arrayBuffer());
	const contentType = detectRasterImageContentType(bytes);
	if (!contentType) return { ok: false as const, error: 'cover-type-invalid' as const };
	return { ok: true as const, bytes, contentType, version: crypto.randomUUID() };
};

export const resolveConversationCoverImage = async (input: {
	formData: FormData;
	currentCoverImage: string | null;
	assets: App.AssetBucket;
	organizationId: string;
	organizationSlug: string;
	conversationId: string;
	conversationSlug: string;
}): Promise<
	| { ok: true; coverImage: string | null; uploadedKey: string | null }
	| { ok: false; error: ConversationCoverImageError }
> => {
	const intent = parseConversationCoverImageIntent(input.formData);
	if (!intent.ok) return intent;
	if (intent.action === 'keep') {
		return { ok: true, coverImage: input.currentCoverImage, uploadedKey: null };
	}
	if (intent.action === 'delete') {
		return { ok: true, coverImage: null, uploadedKey: null };
	}

	const prepared = await prepareConversationCoverImageUpload(intent.file);
	if (!prepared.ok) return prepared;

	const uploadedKey = conversationCoverImageObjectKey(
		input.organizationId,
		input.conversationId,
		prepared.version
	);
	await input.assets.put(uploadedKey, prepared.bytes, {
		httpMetadata: { contentType: prepared.contentType }
	});
	return {
		ok: true,
		coverImage: conversationCoverImagePath(
			input.organizationSlug,
			input.conversationSlug,
			prepared.version
		),
		uploadedKey
	};
};

export const parseConversationCoverImageIntent = (
	formData: FormData,
	fieldName = 'coverImage'
):
	| { ok: true; action: 'keep' }
	| { ok: true; action: 'delete' }
	| { ok: true; action: 'upload'; file: File }
	| { ok: false; error: ConversationCoverImageError } => {
	const action = String(formData.get(`${fieldName}Action`) ?? 'keep');
	if (action === 'keep') return { ok: true, action: 'keep' };
	if (action === 'delete') return { ok: true, action: 'delete' };
	if (action !== 'upload') return { ok: false, error: 'cover-action-invalid' };
	const file = formData.get(fieldName);
	if (!(file instanceof File) || file.size === 0) return { ok: false, error: 'cover-required' };
	if (file.size > CONVERSATION_COVER_IMAGE_MAX_BYTES) {
		return { ok: false, error: 'cover-too-large' };
	}
	return { ok: true, action: 'upload', file };
};
