const unsafeRedirectCharacters = /[\\\u0000-\u001f\u007f]/;

export const safeLocalRedirect = (value: string | null | undefined, fallback = '/') => {
	if (!value || !value.startsWith('/') || value.startsWith('//')) return fallback;
	if (unsafeRedirectCharacters.test(value)) return fallback;
	return value;
};

export const withRedirectTo = (pathname: string, redirectTo: string) => {
	const parameters = new URLSearchParams({ redirectTo });
	return `${pathname}?${parameters.toString()}`;
};
