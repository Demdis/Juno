import { createServer } from 'node:http';

const port = Number(process.env.JUNO_EMBED_HOST_PORT ?? 4174);
const junoOrigin = process.env.JUNO_E2E_ORIGIN ?? 'http://127.0.0.1:4173';

const escapeAttribute = (value: string) =>
	value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

const server = createServer((request, response) => {
	const url = new URL(request.url ?? '/', `http://${request.headers.host ?? `127.0.0.1:${port}`}`);
	if (url.pathname === '/health') {
		response.writeHead(200, { 'content-type': 'text/plain' });
		response.end('ok');
		return;
	}
	const locators = url.searchParams.getAll('locator');
	const subject = url.searchParams.get('subject');
	const containers = locators
		.map(
			(locator, index) => `<section aria-label="Embed ${index + 1}">
				<div data-juno-embed="" data-juno-organization="demo" data-juno-conversation="media-and-democracy" data-juno-locator="${escapeAttribute(locator)}" data-juno-title="Conversation embed ${index + 1}"${subject ? ` data-juno-external-subject="${escapeAttribute(subject)}"` : ''}></div>
			</section>`
		)
		.join('\n');
	const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Juno embed host</title></head>
<body>
	<h1>Independent publisher</h1>
	${containers || '<p>No embed selected.</p>'}
	<script>
		window.__junoMessages = [];
		window.addEventListener('message', function (event) {
			window.__junoMessages.push({ origin: event.origin, data: event.data });
		});
	</script>
	<script src="${junoOrigin}/embed/v1.js" async></script>
</body>
</html>`;
	response.writeHead(200, {
		'cache-control': 'no-store',
		'content-type': 'text/html; charset=utf-8'
	});
	response.end(html);
});

server.listen(port, '0.0.0.0', () => {
	console.log(`Embed host fixture listening on http://127.0.0.1:${port}`);
});

const close = () => server.close(() => process.exit(0));
process.on('SIGTERM', close);
process.on('SIGINT', close);
