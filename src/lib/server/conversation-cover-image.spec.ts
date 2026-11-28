import { describe, expect, it } from 'vitest';
import {
	conversationCoverImageObjectKey,
	conversationCoverImagePath,
	detectConversationCoverImageContentType,
	getManagedConversationCoverImageKey,
	parseConversationCoverImageIntent
} from './conversation-cover-image';

describe('conversation cover image storage', () => {
	it('recognizes supported raster formats by file signature', () => {
		expect(
			detectConversationCoverImageContentType(
				new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
			)
		).toBe('image/png');
		expect(detectConversationCoverImageContentType(new Uint8Array([0xff, 0xd8, 0xff]))).toBe(
			'image/jpeg'
		);
		expect(detectConversationCoverImageContentType(new TextEncoder().encode('RIFF0000WEBP'))).toBe(
			'image/webp'
		);
		expect(
			detectConversationCoverImageContentType(new TextEncoder().encode('<svg></svg>'))
		).toBeNull();
	});

	it('only resolves managed current cover paths to object keys', () => {
		const version = '123e4567-e89b-12d3-a456-426614174000';
		const path = conversationCoverImagePath('demo org', 'town-hall', version);
		expect(
			getManagedConversationCoverImageKey('org-1', 'conv-1', 'demo org', 'town-hall', path)
		).toBe(conversationCoverImageObjectKey('org-1', 'conv-1', version));
		expect(
			getManagedConversationCoverImageKey(
				'org-1',
				'conv-1',
				'demo org',
				'town-hall',
				'https://example.com/cover.png'
			)
		).toBeNull();
	});

	it('rejects invalid cover upload intents', () => {
		const formData = new FormData();
		formData.set('coverImageAction', 'upload');
		expect(parseConversationCoverImageIntent(formData)).toEqual({
			ok: false,
			error: 'cover-required'
		});
	});
});
