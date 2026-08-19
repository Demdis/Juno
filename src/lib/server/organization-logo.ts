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

export { detectRasterImageContentType as detectOrganizationLogoContentType } from './image-content-type';
