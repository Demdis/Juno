/** Refresh code only when the user leaves the current page through a link or browser history. */
export function shouldLoadNewVersion(options: {
	updated: boolean;
	type: string;
	shallow: boolean;
	from: URL | null;
	to: URL;
}): boolean {
	return (
		options.updated &&
		!options.shallow &&
		(options.type === 'link' || options.type === 'popstate') &&
		options.from !== null &&
		(options.from.pathname !== options.to.pathname || options.from.search !== options.to.search)
	);
}
