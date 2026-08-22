export interface AuthEmailContent {
	intro: string;
	action: string;
	url: string;
	expires: string;
	ignore: string;
}

export type AuthEmailColorScheme = 'auto' | 'light' | 'dark';

const escapeHtml = (value: string) =>
	value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&#039;');

const lightPalette = {
	body: '#f6f5f2',
	card: '#ffffff',
	cardBorder: '#e5e3de',
	title: '#171717',
	copy: '#171717',
	muted: '#68645d',
	button: '#183a2a',
	buttonText: '#f7f9f8'
} as const;

const darkPalette = {
	body: '#1c1b19',
	card: '#2a2824',
	cardBorder: '#4a4741',
	title: '#f4f1ea',
	copy: '#f4f1ea',
	muted: '#b7b2a8',
	button: '#f3efe6',
	buttonText: '#183a2a'
} as const;

export function renderAuthEmailHtml(
	content: AuthEmailContent,
	colorScheme: AuthEmailColorScheme = 'auto'
): string {
	const safeUrl = escapeHtml(content.url);
	const palette = colorScheme === 'dark' ? darkPalette : lightPalette;
	const supportedSchemes = colorScheme === 'auto' ? 'light dark' : colorScheme;
	const adaptiveStyles =
		colorScheme === 'auto'
			? `
    @media (prefers-color-scheme: dark) {
      .email-body { background-color: ${darkPalette.body} !important; }
      .email-card { background-color: ${darkPalette.card} !important; border-color: ${darkPalette.cardBorder} !important; }
      .email-title, .email-copy { color: ${darkPalette.title} !important; }
      .email-muted { color: ${darkPalette.muted} !important; }
      .email-button {
        background-color: ${darkPalette.button} !important;
        background-image: linear-gradient(${darkPalette.button}, ${darkPalette.button}) !important;
        border-color: ${darkPalette.button} !important;
        color: ${darkPalette.buttonText} !important;
      }
    }
    [data-ogsc] .email-button,
    [data-ogsb] .email-button {
      background-color: ${darkPalette.button} !important;
      background-image: linear-gradient(${darkPalette.button}, ${darkPalette.button}) !important;
      border-color: ${darkPalette.button} !important;
      color: ${darkPalette.buttonText} !important;
    }`
			: '';

	return `<!doctype html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="${supportedSchemes}">
  <meta name="supported-color-schemes" content="${supportedSchemes}">
  <title>Juno</title>
  <style>
    :root { color-scheme: ${supportedSchemes}; supported-color-schemes: ${supportedSchemes}; }${adaptiveStyles}
  </style>
</head>
<body class="email-body" style="margin:0;background-color:${palette.body};color:${palette.copy};font-family:Arial,Helvetica,sans-serif">
  <div style="max-width:560px;margin:0 auto;padding:40px 20px">
    <div class="email-card" style="background-color:${palette.card};border:1px solid ${palette.cardBorder};border-radius:12px;padding:32px">
      <p class="email-title" style="margin:0 0 24px;font-size:24px;font-weight:700;color:${palette.title}">Juno</p>
      <p class="email-copy" style="margin:0 0 24px;line-height:1.6;color:${palette.copy}">${escapeHtml(content.intro)}</p>
      <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 24px">
        <tr>
          <td>
            <a class="email-button" href="${safeUrl}" style="display:inline-block;border-radius:8px;background-color:${palette.button};background-image:linear-gradient(${palette.button},${palette.button});border:1px solid ${palette.button};color:${palette.buttonText};padding:12px 20px;text-decoration:none;font-weight:600;font-size:16px;line-height:1.25">${escapeHtml(content.action)}</a>
          </td>
        </tr>
      </table>
      <p class="email-muted" style="margin:0;color:${palette.muted};font-size:14px;line-height:1.5">${escapeHtml(content.expires)}</p>
      <p class="email-muted" style="margin:16px 0 0;color:${palette.muted};font-size:14px;line-height:1.5">${escapeHtml(content.ignore)}</p>
    </div>
  </div>
</body>
</html>`;
}

export function renderAuthEmailText(content: AuthEmailContent): string {
	return `Juno\n\n${content.intro}\n\n${content.action}: ${content.url}\n\n${content.expires}\n\n${content.ignore}`;
}
