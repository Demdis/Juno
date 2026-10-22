# Narrow iframe mixed-version loader correction

## Scope and implementation

Root: `/Users/beowulf/code/demdis/juno`.
Candidate: `/var/folders/_7/px5lzgc975df7638q14ctdmw0000gn/T/juno-release-j87acj6_/candidate`.
Candidate branch (supplied): `release/verified-settings-iframe-j87acj6_`.

Read both actual loader and existing regression-test files, both AGENTS files, Root development,
frontend and iframe guidance, the independent candidate review and candidate audit manifest before
editing. Both worktrees' loader/test preimages were byte-identical; their hashes matched the original
external candidate manifest. Changes are limited to those two source paths in each tree. This report,
the candidate-audit addendum and its external hash manifest are outside the candidate.

The modern API is registered once using `Symbol.for('juno.embed.loader.v2')`, with a private versioned
string fallback when the Symbol registry is unavailable. Every modern execution reuses that API and
its original closure's WeakMap. Declarative URL resolution remains local to the executing script, but
mounting calls the modern API rather than an unversioned global that may belong to cached legacy v1.
The public `window.JunoEmbed` is exposed only when absent; an existing frozen/nonconfigurable global
is neither replaced nor mutated. Modern v1 alias and v2 share the same internal API. No protocol,
URL/fragment, storage, credential, CSP, server, or source/provenance semantics changed. Existing mount,
wrapper-event and destroy implementation bodies remain unchanged. No new UI copy or translations.

## Verification and limits

- Exact Root/candidate byte equivalence passed for both modified files before and after changes.
- All 16 current external candidate-manifest hashes match their files. Membership is unchanged;
  only loader/test hashes changed. This is not 16-file approval or a new broad review.
- The original focused test cases are preserved verbatim from the first existing parameterized test
  through EOF; new cases and helper parameters are additive. New cases assert a frozen legacy API
  is unchanged/not called, a SCRIPT gets a sibling DIV, repeated modern alias/v2 executions dedup,
  and modern-first public mount/destroy/remount keeps its registry and API identity.
- Both loader bodies parse with Node VM. Trailing-whitespace scans pass for both source paths.
- Dependency-free Node VM verification reuses the existing test's self-contained DOM mocks, stripping
  only TypeScript types with Node's built-in API; no application/framework/config imports execute.
  **12 mock cases passed: six per tree**, consisting of four frozen-legacy-first combinations
  (DOMContentLoaded/complete times Symbol-registry/string-fallback) and two modern-first cross-alias
  API/destroy/remount/event combinations (Symbol-registry/string-fallback). Each mixed case checks
  visible DIV placement, no SCRIPT children/errors, no legacy calls, unchanged public descriptor,
  repeated v1/v2 dedup and one listener. These are mock case counts, not browser or Vitest results.
- Two additional sensitivity checks (one per tree) use the exact saved loader preimage with the same
  frozen legacy stand-in: it invokes the old API and creates no visible DIV, demonstrating that this
  regression distinguishes the faulty preimage. The stand-in does not execute the full BASE asset.
- **Real mixed-v1 browser test: NOT YET RUN.** Full cached BASE-then-v2 runtime, actual browser layout,
  framework/unit suite, typecheck, formatting/lint runner and builds remain unverified. Parent must
  independently review the patch and perform the separately authorized real mixed-v1 check.
- No package-manager commands, dependency installs, SDK/config execution, Vite/Kit/browser/Chromium,
  E2E, database, service-control, Git/index/HEAD/staging/commit, or deployment operations occurred.
  Root5184/PID62915 was not operated on or independently health-checked. Source HMR may occur normally.
- No claim of release readiness or new approval. All source ownership leases are released.

Private helper/captures and preimages are outside candidate under
`/tmp/juno-mixed-version-fix-j87acj6`; directory is owner-only and captures/helpers were created
owner-only before execution. No private raw stdout/stderr, stack, identity, credentials, environment,
or capability URL is included here.

## Exact patch and preimages

Each patch below applies identically to Root and candidate from the recorded preimage. Preimages
were saved before editing; no worktree was overwritten from the other worktree.

### `src/lib/embed/loader.ts`

Preimage SHA-256: `ebb6c80e13e4fbb3183c669099a4e69fed5681b051253a249f6f350fd987d311`  
Current SHA-256: `d5864236077a8172943ec64c0da782cf6c457f49a6097ef313d05390ad7c491c`

```diff
--- preimage/src/lib/embed/loader.ts
+++ current/src/lib/embed/loader.ts
@@ -196,12 +196,18 @@
 				var resolved = resolveEmbedUrl(options);
 				if (!resolved) throw new TypeError('A documented Juno embed URL is required.');
 				options.url = resolved.url.href;
-				window.JunoEmbed.mount(container, options);
+				api.mount(container, options);
 			} catch (error) { dispatch(container, 'juno:error', { code: 'initialization-invalid', recoverable: false }); }
 		}
 	}
 
-	var api = Object.freeze({ mount: mount });
+	// Cached legacy loaders may own a frozen JunoEmbed global. Share only modern mounts.
+	var apiKey = typeof Symbol === 'function' && typeof Symbol.for === 'function' ? Symbol.for('juno.embed.loader.v2') : '__junoEmbedLoaderV2';
+	var api = window[apiKey];
+	if (!api) {
+		api = Object.freeze({ mount: mount });
+		Object.defineProperty(window, apiKey, { value: api, configurable: false, writable: false });
+	}
 	if (!window.JunoEmbed) Object.defineProperty(window, 'JunoEmbed', { value: api, configurable: false, writable: false });
 	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountDeclarative, { once: true });
 	else mountDeclarative();
```

### `src/lib/embed/loader.test.ts`

Preimage SHA-256: `123737aa976d044219fedd7ce8906739c2e5ac3c0fc9c4dd609d008b69323fad`  
Current SHA-256: `8bb4d001b9b085799be3bd23abfeb1e8611683672e9dcaa9cf10b313eb3956a1`

```diff
--- preimage/src/lib/embed/loader.test.ts
+++ current/src/lib/embed/loader.test.ts
@@ -69,6 +69,7 @@
 		declarative?: FakeContainer[];
 		loading?: boolean;
 		assetRevision?: 'v1' | 'v2';
+		legacyApi?: { mount: () => void };
 	} = {}
 ) {
 	const listeners = new Map<string, Set<Listener>>();
@@ -116,8 +117,16 @@
 		removeEventListener: (kind: string, listener: Listener) => listeners.get(kind)?.delete(listener)
 	};
 	window.window = window;
-	const execute = () =>
-		vm.runInNewContext(EMBED_LOADER_SOURCE, {
+	if (options.legacyApi) {
+		Object.defineProperty(window, 'JunoEmbed', {
+			value: options.legacyApi,
+			configurable: false,
+			writable: false
+		});
+	}
+	const execute = (assetRevision = options.assetRevision ?? 'v2') => {
+		document.currentScript.src = `https://juno.example/embed/${assetRevision}.js`;
+		return vm.runInNewContext(EMBED_LOADER_SOURCE, {
 			window,
 			document,
 			URL,
@@ -131,6 +140,7 @@
 			Error,
 			TypeError
 		});
+	};
 	execute();
 	const emit = (event: Record<string, unknown>) => {
 		for (const listener of listeners.get('message') ?? []) listener(event);
@@ -146,6 +156,7 @@
 		execute,
 		domReady: () => domReady?.(),
 		storage,
+		window,
 		listenerCount: () => listeners.get('message')?.size ?? 0
 	};
 }
@@ -172,6 +183,61 @@
 }
 
 describe('immutable embed loader', () => {
+	it('keeps a frozen legacy global untouched while modern scripts share visible mounts', () => {
+		let legacyCalls = 0;
+		const legacyApi = Object.freeze({
+			mount: () => {
+				legacyCalls += 1;
+			}
+		});
+		const script = new FakeContainer({
+			'data-juno-embed': LOCATOR,
+			'data-juno-organization': 'demo',
+			'data-juno-conversation': 'public-life'
+		});
+		script.tagName = 'SCRIPT';
+		const runtime = setup({ declarative: [script], legacyApi });
+		const visible = script.nextElementSibling!;
+		expect(visible.tagName).toBe('DIV');
+		expect(visible.children).toHaveLength(1);
+		expect(visible.children[0]?.src).toContain(EMBED_URL + '#');
+		expect(script.children).toHaveLength(0);
+		expect(script.events).toEqual([]);
+
+		runtime.execute('v1');
+		runtime.execute('v2');
+		expect(script.nextElementSibling).toBe(visible);
+		expect(visible.children).toHaveLength(1);
+		expect(runtime.listenerCount()).toBe(1);
+		expect(legacyCalls).toBe(0);
+		expect(runtime.window.JunoEmbed).toBe(legacyApi);
+		expect(Object.isFrozen(legacyApi)).toBe(true);
+		expect(Object.getOwnPropertyDescriptor(runtime.window, 'JunoEmbed')).toMatchObject({
+			value: legacyApi,
+			configurable: false,
+			writable: false
+		});
+	});
+
+	it('retains the modern-first public API and registry across the v1 alias and v2 asset', () => {
+		const container = new FakeContainer({ 'data-juno-embed': EMBED_URL });
+		const runtime = setup({ declarative: [container], assetRevision: 'v1' });
+		const handle = runtime.api.mount(container, { url: EMBED_URL });
+		runtime.execute('v2');
+		expect(runtime.window.JunoEmbed).toBe(runtime.api);
+		expect(Object.isFrozen(runtime.api)).toBe(true);
+		expect(runtime.api.mount(container, { url: EMBED_URL })).toBe(handle);
+		expect(container.children).toEqual([handle.iframe]);
+		expect(runtime.listenerCount()).toBe(1);
+		handle.destroy();
+		expect(container.children).toEqual([]);
+		expect(runtime.listenerCount()).toBe(0);
+		runtime.execute('v1');
+		expect(container.children).toHaveLength(1);
+		expect(container.children[0]).not.toBe(handle.iframe);
+		expect(runtime.listenerCount()).toBe(1);
+	});
+
 	it.each([false, true])(
 		'mounts the generated article script visibly, once, with loading=%s',
 		(loading) => {
```
