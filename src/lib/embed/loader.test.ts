import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { EMBED_LOADER_SOURCE } from './loader';

const LOCATOR = 'placement_locator_1234567890';
const EMBED_URL = `https://juno.example/o/demo/c/public-life/embed/${LOCATOR}`;
const RESUME = 'resume_credential_123456789012345678901234567890';

type Listener = (event: Record<string, unknown>) => void;

class FakeContainer {
	tagName = 'DIV';
	nextElementSibling: FakeContainer | null = null;
	after(container: FakeContainer) {
		this.nextElementSibling = container;
	}
	remove() {
		/* detached generated container */
	}
	attributes = new Map<string, string>();
	children: FakeIframe[] = [];
	events: Array<{ type: string; detail: unknown }> = [];

	constructor(attributes: Record<string, string> = {}) {
		for (const [key, value] of Object.entries(attributes)) this.attributes.set(key, value);
	}

	appendChild(frame: FakeIframe) {
		this.children.push(frame);
		frame.parentNode = this;
	}

	removeChild(frame: FakeIframe) {
		this.children = this.children.filter((candidate) => candidate !== frame);
		frame.parentNode = null;
	}

	getAttribute(name: string) {
		return this.attributes.get(name) ?? null;
	}

	dispatchEvent(event: { type: string; detail: unknown }) {
		this.events.push(event);
		return true;
	}
}

class FakeIframe {
	src = '';
	title = '';
	style: Record<string, string> = {};
	attributes = new Map<string, string>();
	parentNode: FakeContainer | null = null;
	posts: Array<{ message: Record<string, unknown>; targetOrigin: string }> = [];
	contentWindow = {
		postMessage: (message: Record<string, unknown>, targetOrigin: string) => {
			this.posts.push({ message, targetOrigin });
		}
	};

	setAttribute(name: string, value: string) {
		this.attributes.set(name, value);
	}
}

function setup(
	options: {
		storageThrows?: boolean;
		declarative?: FakeContainer[];
		loading?: boolean;
		assetRevision?: 'v1' | 'v2';
		legacyApi?: { mount: () => void };
	} = {}
) {
	const listeners = new Map<string, Set<Listener>>();
	const storage = new Map<string, string>();
	let nextUuid = 1;
	let domReady: (() => void) | undefined;
	const document = {
		currentScript: { src: `https://juno.example/embed/${options.assetRevision ?? 'v2'}.js` },
		readyState: options.loading ? 'loading' : 'complete',
		createElement: (tag: string) => (tag === 'div' ? new FakeContainer() : new FakeIframe()),
		querySelectorAll: () => options.declarative ?? [],
		addEventListener: (_kind: string, listener: () => void) => {
			domReady = listener;
		}
	};
	const window: Record<string, unknown> = {
		document,
		location: { href: 'https://publisher.example/article?campaign=private' },
		crypto: {
			randomUUID: () => `00000000-0000-4000-8000-${String(nextUuid++).padStart(12, '0')}`
		},
		localStorage: {
			getItem: (key: string) => {
				if (options.storageThrows) throw new Error('storage blocked');
				return storage.get(key) ?? null;
			},
			setItem: (key: string, value: string) => {
				if (options.storageThrows) throw new Error('storage blocked');
				storage.set(key, value);
			}
		},
		CustomEvent: class {
			type: string;
			detail: unknown;
			constructor(type: string, init: { detail: unknown }) {
				this.type = type;
				this.detail = init.detail;
			}
		},
		addEventListener: (kind: string, listener: Listener) => {
			const kindListeners = listeners.get(kind) ?? new Set();
			kindListeners.add(listener);
			listeners.set(kind, kindListeners);
		},
		removeEventListener: (kind: string, listener: Listener) => listeners.get(kind)?.delete(listener)
	};
	window.window = window;
	if (options.legacyApi) {
		Object.defineProperty(window, 'JunoEmbed', {
			value: options.legacyApi,
			configurable: false,
			writable: false
		});
	}
	const execute = (assetRevision = options.assetRevision ?? 'v2') => {
		document.currentScript.src = `https://juno.example/embed/${assetRevision}.js`;
		return vm.runInNewContext(EMBED_LOADER_SOURCE, {
			window,
			document,
			URL,
			URLSearchParams,
			Object,
			WeakMap,
			Uint8Array,
			Date,
			isNaN,
			isFinite,
			Error,
			TypeError
		});
	};
	execute();
	const emit = (event: Record<string, unknown>) => {
		for (const listener of listeners.get('message') ?? []) listener(event);
	};
	return {
		api: window.JunoEmbed as {
			mount: (
				container: FakeContainer,
				options: Record<string, unknown>
			) => { iframe: FakeIframe; frameInstanceId: string; destroy: () => void };
		},
		emit,
		execute,
		domReady: () => domReady?.(),
		storage,
		window,
		listenerCount: () => listeners.get('message')?.size ?? 0
	};
}

function envelope(handle: { frameInstanceId: string }, kind: string, payload: unknown) {
	return {
		protocol: 'juno-conversation-embed/v1',
		embedLocator: LOCATOR,
		frameInstanceId: handle.frameInstanceId,
		kind,
		payload
	};
}

function ready(
	runtime: ReturnType<typeof setup>,
	handle: ReturnType<ReturnType<typeof setup>['api']['mount']>
) {
	runtime.emit({
		origin: 'https://juno.example',
		source: handle.iframe.contentWindow,
		data: envelope(handle, 'juno.embed.ready', {})
	});
}

describe('immutable embed loader', () => {
	it('keeps a frozen legacy global untouched while modern scripts share visible mounts', () => {
		let legacyCalls = 0;
		const legacyApi = Object.freeze({
			mount: () => {
				legacyCalls += 1;
			}
		});
		const script = new FakeContainer({
			'data-juno-embed': LOCATOR,
			'data-juno-organization': 'demo',
			'data-juno-conversation': 'public-life'
		});
		script.tagName = 'SCRIPT';
		const runtime = setup({ declarative: [script], legacyApi });
		const visible = script.nextElementSibling!;
		expect(visible.tagName).toBe('DIV');
		expect(visible.children).toHaveLength(1);
		expect(visible.children[0]?.src).toContain(EMBED_URL + '#');
		expect(script.children).toHaveLength(0);
		expect(script.events).toEqual([]);

		runtime.execute('v1');
		runtime.execute('v2');
		expect(script.nextElementSibling).toBe(visible);
		expect(visible.children).toHaveLength(1);
		expect(runtime.listenerCount()).toBe(1);
		expect(legacyCalls).toBe(0);
		expect(runtime.window.JunoEmbed).toBe(legacyApi);
		expect(Object.isFrozen(legacyApi)).toBe(true);
		expect(Object.getOwnPropertyDescriptor(runtime.window, 'JunoEmbed')).toMatchObject({
			value: legacyApi,
			configurable: false,
			writable: false
		});
	});

	it('retains the modern-first public API and registry across the v1 alias and v2 asset', () => {
		const container = new FakeContainer({ 'data-juno-embed': EMBED_URL });
		const runtime = setup({ declarative: [container], assetRevision: 'v1' });
		const handle = runtime.api.mount(container, { url: EMBED_URL });
		runtime.execute('v2');
		expect(runtime.window.JunoEmbed).toBe(runtime.api);
		expect(Object.isFrozen(runtime.api)).toBe(true);
		expect(runtime.api.mount(container, { url: EMBED_URL })).toBe(handle);
		expect(container.children).toEqual([handle.iframe]);
		expect(runtime.listenerCount()).toBe(1);
		handle.destroy();
		expect(container.children).toEqual([]);
		expect(runtime.listenerCount()).toBe(0);
		runtime.execute('v1');
		expect(container.children).toHaveLength(1);
		expect(container.children[0]).not.toBe(handle.iframe);
		expect(runtime.listenerCount()).toBe(1);
	});

	it.each([false, true])(
		'mounts the generated article script visibly, once, with loading=%s',
		(loading) => {
			const script = new FakeContainer({
				'data-juno-embed': LOCATOR,
				'data-juno-organization': 'demo',
				'data-juno-conversation': 'public-life'
			});
			script.tagName = 'SCRIPT';
			const runtime = setup({ declarative: [script], loading });
			if (loading) {
				expect(script.nextElementSibling).toBeNull();
				runtime.domReady();
			}
			expect(script.events).toEqual([]);
			expect(script.children).toHaveLength(0);
			const visible = script.nextElementSibling!;
			expect(visible.children).toHaveLength(1);
			expect(visible.children[0]?.src).toContain(EMBED_URL + '#');
			runtime.execute();
			runtime.domReady();
			expect(script.nextElementSibling).toBe(visible);
			expect(visible.children).toHaveLength(1);
			expect(runtime.listenerCount()).toBe(1);
		}
	);

	it('mounts multiple isolated frames and keeps identity values out of URLs', () => {
		const runtime = setup();
		const first = runtime.api.mount(new FakeContainer(), {
			url: EMBED_URL,
			locale: 'pt-BR',
			externalSubject: 'host-user:42'
		});
		const second = runtime.api.mount(new FakeContainer(), { url: EMBED_URL });

		expect(first.frameInstanceId).not.toBe(second.frameInstanceId);
		expect(first.iframe.src).toContain(
			`#parentOrigin=https%3A%2F%2Fpublisher.example&frameInstanceId=${first.frameInstanceId}`
		);
		expect(first.iframe.src).not.toContain('host-user');
		expect(first.iframe.src).not.toContain('campaign');
		ready(runtime, first);
		expect(first.iframe.posts).toEqual([
			{
				targetOrigin: 'https://juno.example',
				message: {
					protocol: 'juno-conversation-embed/v1',
					embedLocator: LOCATOR,
					frameInstanceId: first.frameInstanceId,
					kind: 'juno.embed.initialize',
					payload: { locale: 'pt-BR', externalSubject: 'host-user:42' }
				}
			}
		]);
		expect(first.iframe.posts[0]?.targetOrigin).not.toBe('*');
	});

	it('ignores spoofed and malformed messages and accepts only strictly bounded resize', () => {
		const runtime = setup();
		const handle = runtime.api.mount(new FakeContainer(), { url: EMBED_URL });
		const validResize = envelope(handle, 'juno.embed.resize', { height: 640.5 });

		for (const event of [
			{
				origin: 'https://attacker.example',
				source: handle.iframe.contentWindow,
				data: validResize
			},
			{ origin: 'https://juno.example', source: {}, data: validResize },
			...[
				{ ...validResize, embedLocator: 'other_placement_1234567890' },
				{ ...validResize, frameInstanceId: 'wrong-instance' },
				...[-1, 10001, NaN, Infinity, '640'].map((height) =>
					envelope(handle, 'juno.embed.resize', { height })
				)
			].map((data) => ({
				origin: 'https://juno.example',
				source: handle.iframe.contentWindow,
				data
			})),
			{
				origin: 'https://juno.example',
				source: handle.iframe.contentWindow,
				data: { ...validResize, protocol: 'juno-conversation-embed/v2' }
			},
			{
				origin: 'https://juno.example',
				source: handle.iframe.contentWindow,
				data: envelope(handle, 'juno.embed.resize', { height: 99 })
			},
			{
				origin: 'https://juno.example',
				source: handle.iframe.contentWindow,
				data: envelope(handle, 'juno.embed.resize', { height: 500, answers: ['secret'] })
			},
			{
				origin: 'https://juno.example',
				source: handle.iframe.contentWindow,
				data: { ...validResize, participantId: 'leak' }
			}
		])
			runtime.emit(event);

		expect(handle.iframe.style.height).toBeUndefined();
		runtime.emit({
			origin: 'https://juno.example',
			source: handle.iframe.contentWindow,
			data: validResize
		});
		expect(handle.iframe.style.height).toBe('640.5px');
	});

	it('persists issued resume credentials and falls back to frame-process memory', () => {
		for (const storageThrows of [false, true]) {
			const runtime = setup({ storageThrows });
			const first = runtime.api.mount(new FakeContainer(), { url: EMBED_URL });
			runtime.emit({
				origin: 'https://juno.example',
				source: first.iframe.contentWindow,
				data: envelope(first, 'juno.embed.resume-issued', {
					credential: RESUME,
					expiresAt: '2027-09-01T12:00:00Z'
				})
			});
			const second = runtime.api.mount(new FakeContainer(), { url: EMBED_URL });
			ready(runtime, second);
			expect(second.iframe.posts[0]?.message).toMatchObject({
				kind: 'juno.embed.initialize',
				payload: { resumeCredential: RESUME }
			});
			if (!storageThrows) expect([...runtime.storage.values()]).toEqual([RESUME]);
		}
	});

	it('resumes repeated snippets of one placement as the first issued participant', () => {
		const runtime = setup();
		const first = runtime.api.mount(new FakeContainer(), { url: EMBED_URL });
		const second = runtime.api.mount(new FakeContainer(), { url: EMBED_URL });
		ready(runtime, first);
		ready(runtime, second);
		expect(first.iframe.posts[0]?.message).toMatchObject({ payload: {} });
		expect(second.iframe.posts).toEqual([]);
		runtime.emit({
			origin: 'https://juno.example',
			source: first.iframe.contentWindow,
			data: envelope(first, 'juno.embed.resume-issued', {
				credential: RESUME,
				expiresAt: '2027-09-01T12:00:00Z'
			})
		});
		expect(second.iframe.posts[0]?.message).toMatchObject({
			kind: 'juno.embed.initialize',
			payload: { resumeCredential: RESUME }
		});
	});

	it('lets a waiting snippet initialize on its own when the first frame fails or closes', () => {
		const runtime = setup();
		const first = runtime.api.mount(new FakeContainer(), { url: EMBED_URL });
		const second = runtime.api.mount(new FakeContainer(), { url: EMBED_URL });
		const third = runtime.api.mount(new FakeContainer(), { url: EMBED_URL });
		ready(runtime, first);
		ready(runtime, second);
		ready(runtime, third);
		runtime.emit({
			origin: 'https://juno.example',
			source: first.iframe.contentWindow,
			data: envelope(first, 'juno.embed.error', { code: 'rate-limited', recoverable: true })
		});
		expect(second.iframe.posts).toHaveLength(1);
		expect(third.iframe.posts).toEqual([]);
		second.destroy();
		expect(third.iframe.posts[0]?.message).toMatchObject({ payload: {} });
	});

	it('removes frame and listener on destroy', () => {
		const runtime = setup();
		const container = new FakeContainer();
		const handle = runtime.api.mount(container, { url: EMBED_URL });
		expect(runtime.listenerCount()).toBe(1);
		expect(runtime.api.mount(container, { url: EMBED_URL })).toBe(handle);
		handle.destroy();
		handle.destroy();
		expect(runtime.listenerCount()).toBe(0);
		expect(container.children).toEqual([]);
		ready(runtime, handle);
		expect(handle.iframe.posts).toEqual([]);
		const replacement = runtime.api.mount(container, { url: EMBED_URL });
		expect(replacement.frameInstanceId).not.toBe(handle.frameInstanceId);
		expect(container.children).toEqual([replacement.iframe]);
	});

	it.each(['v1', 'v2'] as const)(
		'discovers declarative containers from the %s asset origin',
		(assetRevision) => {
			const container = new FakeContainer({
				'data-juno-embed': '',
				'data-juno-organization': 'demo',
				'data-juno-conversation': 'public-life',
				'data-juno-locator': LOCATOR
			});
			setup({ declarative: [container], assetRevision });
			expect(container.children).toHaveLength(1);
			expect(container.children[0]?.src).toContain(
				`https://juno.example/o/demo/c/public-life/embed/${LOCATOR}#`
			);
		}
	);
});
