import { createHash } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import postgres from 'postgres';

const JUNO = process.env.JUNO_E2E_ORIGIN ?? 'http://127.0.0.1:4173';
const ALLOWED = process.env.JUNO_E2E_ALLOWED_ORIGIN ?? 'http://allowed.localhost:4174';
const DENIED = process.env.JUNO_E2E_DENIED_ORIGIN ?? 'http://denied.localhost:4174';
const EXACT_A = 'e2e_exact_placement_A_1234567890';
const EXACT_B = 'e2e_exact_placement_B_1234567890';
const POLICY = 'e2e_policy_placement_1234567890';
const EMBED_PATH = (locator: string) => `/o/demo/c/media-and-democracy/embed/${locator}`;
const database = postgres(
	process.env.ORGANIZATION_DATABASE_URL ?? 'postgres://juno:juno@127.0.0.1:5432/juno_organization',
	{ prepare: false, max: 1 }
);

const hostUrl = (origin: string, locators: string[], subject?: string) => {
	const url = new URL('/', origin);
	for (const locator of locators) url.searchParams.append('locator', locator);
	if (subject) url.searchParams.set('subject', subject);
	return url.href;
};

const embed = (page: Page, index = 0) => page.frameLocator('iframe').nth(index);
const resumeKey = (locator: string) => `juno.embed.v1.resume:${JUNO}:${locator}`;
const hashCredential = (credential: string) =>
	createHash('sha256').update(credential).digest('hex');

async function expectVoting(page: Page, index = 0) {
	await expect(
		embed(page, index).getByRole('heading', { name: 'Media and democracy' })
	).toBeVisible();
	await expect(
		embed(page, index).getByText('Media literacy should be a core part of every school curriculum.')
	).toBeVisible();
}

async function setPolicy(origin: string | 'anywhere') {
	if (origin === 'anywhere') {
		await database`update conversation_embed_policy set mode = 'anywhere', origin_rules = '[]'::jsonb, updated_at = floor(extract(epoch from clock_timestamp()) * 1000)::bigint where organization_id = 'org_demo'`;
	} else {
		await database`update conversation_embed_policy set mode = 'allowlist', origin_rules = ${database.json([origin])}, updated_at = floor(extract(epoch from clock_timestamp()) * 1000)::bigint where organization_id = 'org_demo'`;
	}
}

async function setPlacement(status: 'active' | 'disabled') {
	if (status === 'disabled') {
		await database`
			update conversation_embed_placement
			set status = 'disabled',
				disabled_at = floor(extract(epoch from clock_timestamp()) * 1000)::bigint,
				updated_at = floor(extract(epoch from clock_timestamp()) * 1000)::bigint
			where id = 'e2e_embed_policy'
		`;
	} else {
		await database`
			update conversation_embed_placement
			set status = 'active', disabled_at = null,
				updated_at = floor(extract(epoch from clock_timestamp()) * 1000)::bigint
			where id = 'e2e_embed_policy'
		`;
	}
}

test.describe.configure({ mode: 'serial' });
test.afterAll(async () => {
	await setPolicy(ALLOWED);
	await setPlacement('active');
	await database.end();
});

test('serves route-specific framing headers and enforces denied origins in Chromium', async ({
	page,
	request
}) => {
	await setPolicy(ALLOWED);
	const ordinary = await request.get('/o/demo/c/media-and-democracy');
	expect(ordinary.headers()['content-security-policy']).toContain("frame-ancestors 'self'");

	const frameResponse = await request.get(EMBED_PATH(EXACT_A));
	expect(frameResponse.status()).toBe(200);
	expect(frameResponse.headers()['content-security-policy']).toBe(`frame-ancestors ${ALLOWED}`);
	expect(frameResponse.headers()['x-frame-options']).toBeUndefined();
	expect(frameResponse.headers()['cache-control']).toContain('no-store');

	await page.goto(hostUrl(ALLOWED, [EXACT_A]));
	await expectVoting(page);

	const cspErrors: string[] = [];
	page.on('console', (message) => {
		if (message.type() === 'error') cspErrors.push(message.text());
	});
	await page.goto(hostUrl(DENIED, [EXACT_A]));
	await expect(page.locator('iframe')).toHaveCount(1);
	await expect(embed(page).getByRole('heading', { name: 'Media and democracy' })).toHaveCount(0);
	await expect.poll(() => cspErrors.join('\n')).toMatch(/frame|content security policy/i);
});

test('renders translated participant chrome with the matching document language', async ({
	browser
}) => {
	await setPolicy(ALLOWED);
	const context = await browser.newContext({ locale: 'cs', ignoreHTTPSErrors: true });
	const page = await context.newPage();
	try {
		await page.goto(hostUrl(ALLOWED, [EXACT_A]));
		await expect(embed(page).locator('html')).toHaveAttribute('lang', 'cs');
		await expect(embed(page).getByRole('button', { name: 'Souhlasím', exact: true })).toBeVisible();
	} finally {
		await context.close();
	}
});

test('loader isolates frames, validates live messages, and keeps identity out of iframe URLs', async ({
	page
}) => {
	await setPolicy(ALLOWED);
	await page.goto(hostUrl(ALLOWED, [EXACT_A, EXACT_A]));
	await expectVoting(page, 0);
	await expectVoting(page, 1);

	const frames = page.locator('iframe');
	await expect(frames).toHaveCount(2);
	const firstSrc = await frames.nth(0).getAttribute('src');
	const secondSrc = await frames.nth(1).getAttribute('src');
	expect(firstSrc).not.toBe(secondSrc);
	expect(firstSrc).toContain(`#parentOrigin=${encodeURIComponent(ALLOWED)}&frameInstanceId=`);
	expect(firstSrc).not.toMatch(/credential|resume|participant|subject/i);

	await expect
		.poll(async () => frames.nth(0).evaluate((node) => (node as HTMLIFrameElement).style.height))
		.not.toBe('');
	const originalHeight = await frames
		.nth(0)
		.evaluate((node) => (node as HTMLIFrameElement).style.height);
	await embed(page, 0)
		.locator('body')
		.evaluate((_, locator) => {
			const fragment = new URLSearchParams(location.hash.slice(1));
			const envelope = {
				protocol: 'juno-conversation-embed/v1',
				embedLocator: locator,
				frameInstanceId: fragment.get('frameInstanceId'),
				kind: 'juno.embed.resize',
				payload: { height: 9999, participantId: 'spoofed' }
			};
			parent.postMessage(envelope, fragment.get('parentOrigin')!);
			parent.postMessage({ kind: 'e2e.message-marker' }, fragment.get('parentOrigin')!);
		}, EXACT_A);
	await expect
		.poll(() =>
			page.evaluate(() =>
				(
					window as unknown as {
						__junoMessages: Array<{ data?: { kind?: string } }>;
					}
				).__junoMessages.some((entry) => entry.data?.kind === 'e2e.message-marker')
			)
		)
		.toBe(true);
	expect(await frames.nth(0).evaluate((node) => (node as HTMLIFrameElement).style.height)).toBe(
		originalHeight
	);

	await embed(page, 0).getByRole('button', { name: 'Agree', exact: true }).click();
	await expect(
		embed(page, 0).getByText(
			'Public institutions should explain more clearly how important decisions are made.'
		)
	).toBeVisible();
	await expect(
		embed(page, 1).getByText('Media literacy should be a core part of every school curriculum.')
	).toBeVisible();

	const before = await database<{ count: string }[]>`
		select count(*)::text as count from conversation_embed_resume_credential
		where placement_id = 'e2e_embed_exact_a'
	`;
	await page
		.locator('iframe')
		.nth(0)
		.evaluate((frame) => {
			const target = (frame as HTMLIFrameElement).contentWindow!;
			target.postMessage(
				{
					protocol: 'juno-conversation-embed/v1',
					embedLocator: 'e2e_exact_placement_A_1234567890',
					frameInstanceId: 'spoofed',
					kind: 'juno.embed.initialize',
					payload: {},
					extra: true
				},
				'http://127.0.0.1:4173'
			);
		});
	await expect
		.poll(() =>
			page.evaluate(
				() => (window as unknown as { __junoMessages: unknown[] }).__junoMessages.length
			)
		)
		.toBeGreaterThan(0);
	const after = await database<{ count: string }[]>`
		select count(*)::text as count from conversation_embed_resume_credential
		where placement_id = 'e2e_embed_exact_a'
	`;
	expect(after[0]?.count).toBe(before[0]?.count);
});

test('a canonical vote is durable and the opaque host credential resumes without Juno cookies', async ({
	page,
	context
}) => {
	await setPolicy(ALLOWED);
	await page.goto(hostUrl(ALLOWED, [EXACT_A]));
	await expectVoting(page);
	await embed(page).getByRole('button', { name: 'Agree', exact: true }).click();
	await expect(
		embed(page).getByText(
			'Public institutions should explain more clearly how important decisions are made.'
		)
	).toBeVisible();

	const credential = await page.evaluate((key) => localStorage.getItem(key), resumeKey(EXACT_A));
	expect(credential).toMatch(/^[A-Za-z0-9_-]{32,512}$/);
	expect(credential).not.toContain('participant');
	const frameStorage = await embed(page)
		.locator('body')
		.evaluate(() => Object.values(localStorage));
	expect(frameStorage).not.toContain(credential);
	const src = await page.locator('iframe').getAttribute('src');
	expect(src).not.toContain(credential!);

	const rows = await database<
		{ participantId: string; value: string; voteVersion: number; conversationVersion: number }[]
	>`
		select v.participant_id as "participantId", v.value, v.vote_version as "voteVersion",
		       c.vote_version as "conversationVersion"
		from conversation_embed_resume_credential r
		join vote v on v.organization_id = r.organization_id and v.participant_id = r.participant_id
		join conversation c on c.organization_id = v.organization_id and c.id = v.conversation_id
		where r.credential_hash = ${hashCredential(credential!)} and v.statement_id = 'demo_statement_01'
	`;
	expect(rows).toHaveLength(1);
	expect(rows[0]).toMatchObject({ value: 'agree' });
	expect(rows[0]!.voteVersion).toBeGreaterThan(0);
	expect(rows[0]!.conversationVersion).toBeGreaterThanOrEqual(rows[0]!.voteVersion);
	expect(credential).not.toContain(rows[0]!.participantId);
	const rawStored = await database<{ credentialHash: string }[]>`
		select credential_hash as "credentialHash" from conversation_embed_resume_credential
		where credential_hash = ${hashCredential(credential!)}
	`;
	expect(rawStored).toEqual([{ credentialHash: hashCredential(credential!) }]);
	expect(rawStored[0]!.credentialHash).not.toBe(credential);

	await context.clearCookies();
	await page.reload();
	await expect(
		embed(page).getByText(
			'Public institutions should explain more clearly how important decisions are made.'
		)
	).toBeVisible();
	expect(await page.evaluate((key) => localStorage.getItem(key), resumeKey(EXACT_A))).toBe(
		credential
	);
});

test('credentials are placement-bound and policy/status changes apply without cached HTML', async ({
	page
}) => {
	await setPolicy(ALLOWED);
	await setPlacement('active');
	await page.goto(hostUrl(ALLOWED, [EXACT_A]));
	await expectVoting(page);
	const credential = await page.evaluate((key) => localStorage.getItem(key), resumeKey(EXACT_A));
	await page.evaluate(({ key, value }) => localStorage.setItem(key, value!), {
		key: resumeKey(EXACT_B),
		value: credential
	});
	await page.goto(hostUrl(ALLOWED, [EXACT_B]));
	await expect(embed(page).getByRole('alert')).toContainText(/cannot be loaded|unavailable/i);
	await page.evaluate((key) => localStorage.removeItem(key), resumeKey(EXACT_B));
	await page.reload();
	await expectVoting(page);

	await page.goto(hostUrl(ALLOWED, [POLICY]));
	await expectVoting(page);
	await setPolicy(DENIED);
	await page.reload();
	await expect(embed(page).getByRole('heading', { name: 'Media and democracy' })).toHaveCount(0);
	await page.goto(hostUrl(DENIED, [POLICY]));
	await expectVoting(page);

	await setPlacement('disabled');
	const disabledResponse = page.waitForResponse((response) =>
		response.url().includes(EMBED_PATH(POLICY))
	);
	await page.reload();
	expect((await disabledResponse).status()).toBe(404);
	await expect(embed(page).getByRole('heading', { name: 'Media and democracy' })).toHaveCount(0);
	await setPlacement('active');
	await page.reload();
	await expectVoting(page);
});

test('host subjects reuse one canonical participant only under the configured exact-origin policy', async ({
	page
}) => {
	await setPolicy(ALLOWED);
	const subject = 'publisher-user-42';
	await page.goto(hostUrl(ALLOWED, [EXACT_A], subject));
	await expectVoting(page);
	let credential = await page.evaluate((key) => localStorage.getItem(key), resumeKey(EXACT_A));
	const first = await database<{ participantId: string }[]>`
		select participant_id as "participantId" from conversation_embed_resume_credential
		where credential_hash = ${hashCredential(credential!)}
	`;
	await page.goto(hostUrl(ALLOWED, [EXACT_B], subject));
	await expectVoting(page);
	credential = await page.evaluate((key) => localStorage.getItem(key), resumeKey(EXACT_B));
	const second = await database<{ participantId: string }[]>`
		select participant_id as "participantId" from conversation_embed_resume_credential
		where credential_hash = ${hashCredential(credential!)}
	`;
	expect(second[0]!.participantId).toBe(first[0]!.participantId);
	const mappingCount = await database<{ count: string }[]>`
		select count(*)::text as count from conversation_embed_host_subject_mapping
		where host_id = 'e2e_embed_host'
	`;

	await setPolicy('anywhere');
	await page.evaluate((key) => localStorage.removeItem(key), resumeKey(EXACT_A));
	await page.goto(hostUrl(ALLOWED, [EXACT_A], 'must-not-be-trusted-anywhere'));
	await expectVoting(page);
	const fallbackCredential = await page.evaluate(
		(key) => localStorage.getItem(key),
		resumeKey(EXACT_A)
	);
	const fallback = await database<{ participantId: string }[]>`
		select participant_id as "participantId" from conversation_embed_resume_credential
		where credential_hash = ${hashCredential(fallbackCredential!)}
	`;
	expect(fallback[0]!.participantId).not.toBe(first[0]!.participantId);
	const afterCount = await database<{ count: string }[]>`
		select count(*)::text as count from conversation_embed_host_subject_mapping
		where host_id = 'e2e_embed_host'
	`;
	expect(afterCount[0]!.count).toBe(mappingCount[0]!.count);
	const anywhereSrc = await page.locator('iframe').getAttribute('src');
	expect(anywhereSrc).not.toMatch(/publisher-user|must-not-be-trusted|credential|participant/i);
});
