export const ORGANIZATION_LOGO_MAX_BYTES = 2 * 1024 * 1024;

const versionPattern = /^[0-9a-f-]{36}$/;

export const organizationLogoPath = (slug: string, version: string) =>
	`/o/${encodeURIComponent(slug)}/logo/${version}`;

export const organizationLogoObjectKey = (organizationId: string, version: string) =>
	`organization-logos/${organizationId}/${version}`;

export const getManagedOrganizationLogoKey = (
	organizationId: string,
	slug: string,
	logo: string | null
) => {
	if (!logo) return null;
	const prefix = `/o/${encodeURIComponent(slug)}/logo/`;
	if (!logo.startsWith(prefix)) return null;
	const version = logo.slice(prefix.length);
	return versionPattern.test(version) ? organizationLogoObjectKey(organizationId, version) : null;
};

export const detectOrganizationLogoContentType = (bytes: Uint8Array) => {
	if (
		bytes.length >= 8 &&
		bytes[0] === 0x89 &&
		bytes[1] === 0x50 &&
		bytes[2] === 0x4e &&
		bytes[3] === 0x47 &&
		bytes[4] === 0x0d &&
		bytes[5] === 0x0a &&
		bytes[6] === 0x1a &&
		bytes[7] === 0x0a
	) {
		return 'image/png' as const;
	}
	if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
		return 'image/jpeg' as const;
	}
	if (
		bytes.length >= 12 &&
		String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' &&
		String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP'
	) {
		return 'image/webp' as const;
	}
	return null;
};
