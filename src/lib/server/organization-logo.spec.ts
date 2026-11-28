import { describe, expect, it } from 'vitest';
import {
	detectOrganizationLogoContentType,
	getManagedOrganizationLogoKey,
	organizationLogoObjectKey,
	organizationLogoPath
} from './organization-logo';

describe('organization logo storage', () => {
	it('recognizes supported raster formats by file signature', () => {
		expect(
			detectOrganizationLogoContentType(
				new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
			)
		).toBe('image/png');
		expect(detectOrganizationLogoContentType(new Uint8Array([0xff, 0xd8, 0xff]))).toBe(
			'image/jpeg'
		);
		expect(detectOrganizationLogoContentType(new TextEncoder().encode('RIFF0000WEBP'))).toBe(
			'image/webp'
		);
		expect(detectOrganizationLogoContentType(new TextEncoder().encode('<svg></svg>'))).toBeNull();
	});

	it('only resolves managed current logo paths to object keys', () => {
		const version = '123e4567-e89b-12d3-a456-426614174000';
		const path = organizationLogoPath('demo org', version);
		expect(getManagedOrganizationLogoKey('org-1', 'demo org', path)).toBe(
			organizationLogoObjectKey('org-1', version)
		);
		expect(
			getManagedOrganizationLogoKey('org-1', 'demo org', 'https://example.com/logo.png')
		).toBeNull();
	});
});
