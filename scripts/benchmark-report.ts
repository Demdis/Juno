import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium, type BrowserContext, type Cookie } from 'playwright';

type Mode = 'anonymous' | 'authenticated';
type Run = {
	mode: Mode;
	status: number;
	ttfbMs: number;
	responseEndMs: number;
	domContentLoadedMs: number;
	loadMs: number;
	fcpMs: number | null;
	lcpMs: number | null;
	encodedBodyBytes: number;
	decodedBodyBytes: number;
	reportTextHash: string;
	reportMarkupHash: string;
	reportTextBytes: number;
	statementRows: number;
};

type Artifact = {
	createdAt: string;
	label: string;
	baseUrl: string;
	path: string;
	runs: Run[];
};

const root = resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const value = (name: string, fallback?: string) => {
	const index = args.indexOf(`--${name}`);
	return index === -1 ? fallback : args[index + 1];
};
const label = value('label', 'report')!;
const baseUrl = value('base-url', process.env.JUNO_URL ?? 'http://localhost:5173')!.replace(
	/\/$/,
	''
);
const path = value('path', '/o/demdis/c/e975a9f6-8218-47e0-9fee-12b4093086e4/report')!;
const runCount = Number(value('runs', '5'));
const requestedMode = value('mode', 'both');
const comparePath = value('compare');
if (!Number.isInteger(runCount) || runCount < 1 || runCount > 50) {
	throw new Error('--runs must be an integer from 1 to 50.');
}
if (!['both', 'anonymous', 'authenticated'].includes(requestedMode!)) {
	throw new Error('--mode must be both, anonymous, or authenticated.');
}

const authFile = join(root, '.dev', 'auth.json');
type SavedCookie = Cookie;
const savedAuth = existsSync(authFile)
	? (JSON.parse(readFileSync(authFile, 'utf8')) as { cookies?: SavedCookie[] })
	: null;
const modes: Mode[] =
	requestedMode === 'both' ? ['anonymous', 'authenticated'] : [requestedMode as Mode];
if (modes.includes('authenticated') && !savedAuth?.cookies?.length) {
	throw new Error('No saved development authentication. Run ./dev-cli auth login first.');
}

const hash = (text: string) => createHash('sha256').update(text).digest('hex').slice(0, 16);
const round = (number: number) => Math.round(number * 10) / 10;
const median = (numbers: number[]) => {
	const sorted = [...numbers].sort((left, right) => left - right);
	const middle = Math.floor(sorted.length / 2);
	return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

async function seededCookies(mode: Mode): Promise<Cookie[]> {
	const context = await browser.newContext();
	if (mode === 'authenticated') await context.addCookies(savedAuth!.cookies!);
	const page = await context.newPage();
	const response = await page.goto(`${baseUrl}${path}`, { waitUntil: 'domcontentloaded' });
	if (!response?.ok()) {
		throw new Error(`${mode} benchmark setup returned ${response?.status() ?? 'no response'}.`);
	}
	const cookies = await context.cookies(baseUrl);
	await context.close();
	return cookies;
}

async function measure(mode: Mode, cookies: Cookie[]): Promise<Run> {
	const context: BrowserContext = await browser.newContext({
		viewport: { width: 1440, height: 900 }
	});
	await context.addCookies(cookies);
	const page = await context.newPage();
	await page.addInitScript(() => {
		const values: { fcp?: number; lcp?: number } = {};
		Object.defineProperty(window, '__junoBenchmark', { value: values });
		new PerformanceObserver((list) => {
			for (const entry of list.getEntries()) {
				if (entry.name === 'first-contentful-paint') values.fcp = entry.startTime;
			}
		}).observe({ type: 'paint', buffered: true });
		new PerformanceObserver((list) => {
			for (const entry of list.getEntries()) values.lcp = entry.startTime;
		}).observe({ type: 'largest-contentful-paint', buffered: true });
	});

	const response = await page.goto(`${baseUrl}${path}`, { waitUntil: 'domcontentloaded' });
	if (!response) throw new Error(`${mode} run returned no document response.`);
	const report = page.locator('[data-slot="public-report"]');
	await report.waitFor({ state: 'visible' });
	await page.waitForLoadState('load');
	await page.evaluate(() => document.fonts.ready);
	const measured = await page.evaluate(() => {
		const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
		const values = (window as unknown as { __junoBenchmark: { fcp?: number; lcp?: number } })
			.__junoBenchmark;
		return {
			ttfbMs: navigation.responseStart,
			responseEndMs: navigation.responseEnd,
			domContentLoadedMs: navigation.domContentLoadedEventEnd,
			loadMs: navigation.loadEventEnd,
			fcpMs: values.fcp ?? null,
			lcpMs: values.lcp ?? null,
			encodedBodyBytes: navigation.encodedBodySize,
			decodedBodyBytes: navigation.decodedBodySize
		};
	});
	const reportText = (await report.innerText()).replace(/\s+/g, ' ').trim();
	const reportMarkup = (await report.innerHTML()).replace(/\s+/g, ' ').trim();
	const statementRows = await report
		.locator('[data-slot="report-statements-table"] ol > li')
		.count();
	await context.close();
	return {
		mode,
		status: response.status(),
		...(Object.fromEntries(
			Object.entries(measured).map(([key, number]) => [
				key,
				typeof number === 'number' ? round(number) : number
			])
		) as Omit<
			Run,
			| 'mode'
			| 'status'
			| 'reportTextHash'
			| 'reportMarkupHash'
			| 'reportTextBytes'
			| 'statementRows'
		>),
		reportTextHash: hash(reportText),
		reportMarkupHash: hash(reportMarkup),
		reportTextBytes: Buffer.byteLength(reportText),
		statementRows
	};
}

const browser = await chromium.launch({ headless: true });
const runs: Run[] = [];
try {
	for (const mode of modes) {
		const cookies = await seededCookies(mode);
		for (let run = 0; run < runCount; run += 1) runs.push(await measure(mode, cookies));
	}
} finally {
	await browser.close();
}

const artifact: Artifact = { createdAt: new Date().toISOString(), label, baseUrl, path, runs };
const artifactDirectory = join(root, '.dev', 'benchmarks');
mkdirSync(artifactDirectory, { recursive: true });
const timestamp = artifact.createdAt.replace(/[:.]/g, '-');
const artifactPath = join(
	artifactDirectory,
	`${timestamp}-${label.replace(/[^a-z0-9_-]+/gi, '-')}.json`
);
writeFileSync(artifactPath, `${JSON.stringify(artifact, null, 2)}\n`, { mode: 0o600 });

for (const mode of modes) {
	const selected = runs.filter((run) => run.mode === mode);
	const hashes = [...new Set(selected.map((run) => run.reportTextHash))];
	console.log(
		`${mode}: ttfb ${Math.round(median(selected.map((run) => run.ttfbMs)))}ms, ` +
			`FCP ${Math.round(median(selected.flatMap((run) => (run.fcpMs === null ? [] : [run.fcpMs]))))}ms, ` +
			`load ${Math.round(median(selected.map((run) => run.loadMs)))}ms, ` +
			`report ${hashes.join(',')} (${selected[0].statementRows} rows)`
	);
}
console.log(`saved ${artifactPath.replace(`${root}/`, '')}`);

if (comparePath) {
	const before = JSON.parse(readFileSync(resolve(comparePath), 'utf8')) as Artifact;
	for (const mode of modes) {
		const beforeRuns = before.runs.filter((run) => run.mode === mode);
		const afterRuns = runs.filter((run) => run.mode === mode);
		const beforeHashes = new Set(beforeRuns.map((run) => run.reportTextHash));
		const afterHashes = new Set(afterRuns.map((run) => run.reportTextHash));
		const beforeMarkupHashes = new Set(beforeRuns.map((run) => run.reportMarkupHash));
		const afterMarkupHashes = new Set(afterRuns.map((run) => run.reportMarkupHash));
		if (
			beforeHashes.size !== 1 ||
			afterHashes.size !== 1 ||
			!beforeHashes.has([...afterHashes][0]) ||
			beforeMarkupHashes.size !== 1 ||
			afterMarkupHashes.size !== 1 ||
			!beforeMarkupHashes.has([...afterMarkupHashes][0])
		) {
			throw new Error(`${mode} report content differs from ${comparePath}.`);
		}
	}
	console.log('report content matches comparison artifact');
}
