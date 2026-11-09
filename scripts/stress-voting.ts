/**
 * Concurrent participant voting stress test. Each virtual participant loads the conversation
 * page, holds both live streams open like a browser tab, then votes with think time.
 *
 *   JUNO_ADAPTER=node pnpm build
 *   pnpm stress:voting -- --serve --users 10,100,1000
 *   pnpm stress:voting -- --base-url https://staging.example --users 100 --compare .dev/benchmarks/<baseline>.json
 */
import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import * as devalue from 'devalue';

const root = resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const value = (name: string, fallback?: string) => {
	const index = args.indexOf(`--${name}`);
	return index === -1 ? fallback : args[index + 1];
};
const flag = (name: string) => args.includes(`--${name}`);

const serve = flag('serve');
const port = Number(value('port', '3100'));
const baseUrl = value(
	'base-url',
	serve ? `http://localhost:${port}` : (process.env.JUNO_URL ?? 'http://localhost:5173')
)!.replace(/\/$/, '');
const organizationSlug = value('org', 'demo')!;
const conversationSlug = value('conversation', 'media-and-democracy')!;
const userCounts = value('users', '10,100')!.split(',').map(Number);
const votesPerUser = Number(value('votes', '8'));
// The participant abuse guard blocks 5 votes within 5 s, so keep every gap above 1.25 s.
const [thinkMin, thinkMax] = value('think-ms', '1500-3500')!.split('-').map(Number);
const rampMs = Number(value('ramp-ms', '5000'));
const label = value('label', 'voting')!;
const comparePath = value('compare');
const locator = { organizationSlug, conversationSlug };
const pagePath = `/o/${organizationSlug}/c/${conversationSlug}`;

type Metric = 'page' | 'state' | 'submit' | 'liveFirst';
type Scenario = {
	users: number;
	wallSeconds: number;
	submits: number;
	votesPerSecond: number;
	errors: number;
	errorSamples: string[];
	liveSnapshots: number;
	eligibilityMessages: number;
	serverRssMb: { start: number; peak: number; end: number } | null;
	latencyMs: Record<Metric, { n: number; p50: number; p95: number; p99: number; max: number }>;
};

const encodeArg = (arg: unknown) => Buffer.from(devalue.stringify(arg)).toString('base64url');
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

async function discoverRemoteId() {
	const explicit = value('remote-id');
	if (explicit) return explicit;
	const found = /`([a-z0-9]+)\/submitConversationCard`/;
	const html = await (await fetch(`${baseUrl}${pagePath}`)).text();
	const entries = [...new Set(html.match(/\/_app\/immutable\/entry\/app\.[^"']+\.js/g) ?? [])];
	for (const entry of entries) {
		const app = await (await fetch(`${baseUrl}${entry}`)).text();
		for (const node of new Set(app.match(/nodes\/[\w.-]+\.js/g) ?? [])) {
			const match = found.exec(await (await fetch(`${baseUrl}/_app/immutable/${node}`)).text());
			if (match) return match[1];
		}
	}
	throw new Error('Could not find the conversation remote functions; pass --remote-id.');
}

function startServer(): ChildProcess {
	if (!existsSync(join(root, 'build', 'index.js'))) {
		throw new Error('build/index.js is missing. Run `JUNO_ADAPTER=node pnpm build` first.');
	}
	const vars = Object.fromEntries(
		readFileSync(join(root, '.dev.vars'), 'utf8')
			.split('\n')
			.map((line) => /^([A-Z0-9_]+)="?(.*?)"?$/.exec(line.trim()))
			.filter((match) => match !== null)
			.map((match) => [match[1], match[2]])
	);
	return spawn('node', ['build'], {
		cwd: root,
		stdio: ['ignore', 'ignore', 'inherit'],
		env: {
			...process.env,
			...vars,
			NODE_ENV: 'production',
			// Production enables the shared PostgreSQL live transport; measure that path.
			JUNO_LIVE_UPDATES: 'postgres',
			DEV_ROUTES_ENABLED: 'false',
			// Production builds report to the real Sentry project; never send load-test traffic there.
			JUNO_SENTRY: process.env.JUNO_SENTRY ?? 'off',
			HOST: '127.0.0.1',
			PORT: String(port),
			ORIGIN: baseUrl,
			BETTER_AUTH_URL: baseUrl
		}
	});
}

const rssMb = (pid: number) => {
	try {
		const kb = /VmRSS:\s+(\d+)/.exec(readFileSync(`/proc/${pid}/status`, 'utf8'))?.[1];
		return kb ? Math.round(Number(kb) / 1024) : 0;
	} catch {
		return 0;
	}
};

const percentile = (values: number[], p: number) => {
	if (values.length === 0) return 0;
	const sorted = [...values].sort((a, b) => a - b);
	return Math.round(sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))]);
};

async function runScenario(remoteId: string, users: number, serverPid?: number): Promise<Scenario> {
	const remote = `${baseUrl}/_app/remote/${remoteId}`;
	const latency: Record<Metric, number[]> = { page: [], state: [], submit: [], liveFirst: [] };
	const errorSamples = new Set<string>();
	let errors = 0;
	let liveSnapshots = 0;
	let eligibilityMessages = 0;
	const fail = (message: string) => {
		errors += 1;
		if (errorSamples.size < 8) errorSamples.add(message);
	};
	const timed = async <T>(metric: Metric, run: () => Promise<T>) => {
		const started = performance.now();
		try {
			return await run();
		} finally {
			latency[metric].push(performance.now() - started);
		}
	};

	const participant = async (index: number) => {
		await sleep((rampMs * index) / users);
		const page = await timed('page', () => fetch(`${baseUrl}${pagePath}`));
		await page.text();
		if (!page.ok) return fail(`page ${page.status}`);
		const cookie = (page.headers.get('set-cookie') ?? '').split(';')[0];
		const headers = { cookie, origin: baseUrl, 'content-type': 'application/json' };

		const abort = new AbortController();
		const liveStarted = performance.now();
		const openStream = (name: string, onMessages: (count: number, first: boolean) => void) =>
			fetch(`${remote}/${name}?payload=${encodeArg(locator)}`, { headers, signal: abort.signal })
				.then(async (response) => {
					let first = true;
					for await (const chunk of response.body!) {
						onMessages(
							(
								Buffer.from(chunk)
									.toString()
									.match(/^data: /gm) ?? []
							).length,
							first
						);
						first = false;
					}
				})
				.catch((error: Error) => {
					if (error.name !== 'AbortError') fail(`${name}: ${error.message}`);
				});
		const streams = Promise.all([
			openStream('getConversationLiveState', (count, first) => {
				if (first) latency.liveFirst.push(performance.now() - liveStarted);
				liveSnapshots += count;
			}),
			openStream('getConversationEligibilityUpdates', (count) => {
				eligibilityMessages += count;
			})
		]);

		try {
			const stateResponse = await timed('state', () =>
				fetch(`${remote}/getConversationVotingState?payload=${encodeArg(locator)}`, { headers })
			);
			const stateBody = await stateResponse.json().catch(() => ({}));
			if (stateBody.type !== 'result') return fail(`state ${stateResponse.status}`);
			let state = devalue.parse(stateBody.data)._;

			for (let vote = 0; vote < votesPerUser && state.status === 'active'; vote += 1) {
				await sleep(thinkMin + Math.random() * (thinkMax - thinkMin));
				const card = state.card;
				const answer =
					card.kind === 'statement'
						? { kind: 'statement', value: ['agree', 'disagree', 'skip'][vote % 3] }
						: ['cluster-result', 'text', 'consent'].includes(card.kind)
							? { kind: card.kind, value: true }
							: null;
				if (!answer) return fail(`unsupported card kind ${card.kind}`);
				const payload = encodeArg({
					...locator,
					submissionId: crypto.randomUUID(),
					cardInstanceId: card.cardInstanceId,
					answer
				});
				const response = await timed('submit', () =>
					fetch(`${remote}/submitConversationCard`, {
						method: 'POST',
						headers,
						body: JSON.stringify({ payload })
					})
				);
				const body = await response.json().catch(() => ({}));
				if (body.type !== 'result')
					return fail(`submit ${response.status} ${body.error?.message ?? ''}`);
				const result = devalue.parse(body.data)._;
				if (result.disposition !== 'accepted') fail(`submit disposition ${result.disposition}`);
				state = result.state;
			}
		} catch (error) {
			fail(`participant: ${(error as Error).message}`);
		} finally {
			abort.abort();
			await streams;
		}
	};

	const rss = serverPid ? { start: rssMb(serverPid), peak: 0, end: 0 } : null;
	const sampler = setInterval(() => {
		if (rss && serverPid) rss.peak = Math.max(rss.peak, rssMb(serverPid));
	}, 500);
	const started = performance.now();
	await Promise.all(Array.from({ length: users }, (_, index) => participant(index)));
	const wallSeconds = (performance.now() - started) / 1000;
	clearInterval(sampler);
	if (rss && serverPid) rss.end = rssMb(serverPid);

	const summarize = (values: number[]) => ({
		n: values.length,
		p50: percentile(values, 50),
		p95: percentile(values, 95),
		p99: percentile(values, 99),
		max: percentile(values, 100)
	});
	return {
		users,
		wallSeconds: Number(wallSeconds.toFixed(1)),
		submits: latency.submit.length,
		votesPerSecond: Number((latency.submit.length / wallSeconds).toFixed(1)),
		errors,
		errorSamples: [...errorSamples],
		liveSnapshots,
		eligibilityMessages,
		serverRssMb: rss,
		latencyMs: {
			page: summarize(latency.page),
			state: summarize(latency.state),
			submit: summarize(latency.submit),
			liveFirst: summarize(latency.liveFirst)
		}
	};
}

const printScenario = (scenario: Scenario, before?: Scenario) => {
	const delta = (now: number, then?: number) =>
		then === undefined ? '' : ` (${now - then >= 0 ? '+' : ''}${now - then})`;
	console.log(
		`\n${scenario.users} participants: ${scenario.submits} votes in ${scenario.wallSeconds}s ` +
			`(${scenario.votesPerSecond}/s), ${scenario.errors} errors, ` +
			`${scenario.liveSnapshots} live snapshots, ${scenario.eligibilityMessages} eligibility messages` +
			(scenario.serverRssMb
				? `, server RSS ${scenario.serverRssMb.start}→${scenario.serverRssMb.peak} MB peak`
				: '')
	);
	for (const metric of ['page', 'state', 'submit', 'liveFirst'] as const) {
		const now = scenario.latencyMs[metric];
		const then = before?.latencyMs[metric];
		console.log(
			`  ${metric.padEnd(9)} p50 ${now.p50}ms${delta(now.p50, then?.p50)}  ` +
				`p95 ${now.p95}ms${delta(now.p95, then?.p95)}  p99 ${now.p99}ms  max ${now.max}ms`
		);
	}
	for (const sample of scenario.errorSamples) console.log(`  error: ${sample}`);
};

if (
	serve &&
	(await fetch(`${baseUrl}/readyz`).then(
		() => true,
		() => false
	))
) {
	throw new Error(`Port ${port} is already serving; stop that server or pass --port.`);
}
const server = serve ? startServer() : undefined;
server?.on('exit', (code) => {
	if (code !== null) {
		console.error(`Server exited with code ${code} during the stress test.`);
		process.exit(1);
	}
});
try {
	if (server) {
		for (let attempt = 0; ; attempt += 1) {
			const ready = await fetch(`${baseUrl}/readyz`).then(
				(r) => r.ok,
				() => false
			);
			if (ready) break;
			if (attempt > 60) throw new Error('Server did not become ready.');
			await sleep(500);
		}
	}
	const remoteId = await discoverRemoteId();
	const before = comparePath
		? (JSON.parse(readFileSync(resolve(comparePath), 'utf8')) as { scenarios: Scenario[] })
		: undefined;
	const scenarios: Scenario[] = [];
	for (const users of userCounts) {
		const scenario = await runScenario(remoteId, users, server?.pid);
		scenarios.push(scenario);
		printScenario(
			scenario,
			before?.scenarios.find((s) => s.users === users)
		);
	}
	const artifact = {
		createdAt: new Date().toISOString(),
		label,
		baseUrl,
		conversation: locator,
		votesPerUser,
		thinkMs: [thinkMin, thinkMax],
		rampMs,
		scenarios
	};
	const directory = join(root, '.dev', 'benchmarks');
	mkdirSync(directory, { recursive: true });
	const path = join(directory, `stress-${label}-${artifact.createdAt.replace(/[:.]/g, '-')}.json`);
	writeFileSync(path, `${JSON.stringify(artifact, null, 2)}\n`, { mode: 0o600 });
	console.log(`\nsaved ${path.replace(`${root}/`, '')}`);
} finally {
	server?.removeAllListeners('exit');
	server?.kill();
}
