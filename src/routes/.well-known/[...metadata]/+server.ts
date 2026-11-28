import type { RequestHandler } from './$types';

// Better Auth owns RFC 8414 / RFC 9728 documents, including issuer-path discovery.
export const GET: RequestHandler = ({ locals, request }) => locals.auth.handler(request);
export const HEAD = GET;
