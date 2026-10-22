# Focused generated-snippet browser reproduction

## Outcome

**Current implementation worked on the authorized equivalent external parent. No application-source bug was reproduced and no source patch is justified by this pass.** This is not a claim that the original Ghost installation is fixed or fully equivalent. No external site was visited or modified.

The first real pass loaded the backend-generated snippet unchanged in a static HTML article on `https://localhost:8443`, against the existing normal Juno app on port 5184. It mounted, initialized an anonymous embedded participant, rendered readable frame DOM, and resized across origins. No votes or other participant submissions were made.

## Minimal setup and steps

1. Open the normal owner Distribution UI for the existing disposable conversation. Capture complete rendered update-form values, placement articles, and generated markup privately.
2. Edit only QA iframe `f9197dea-95dd-466c-abfd-0557f7f47b1b`. Add the exact origin `https://localhost:8443`, retaining all existing rules and other fields. The canonical parser accepted it and sorted the rules. Private comparison verified that this was the only rule-set addition and that every other submitted field except the concurrency timestamp stayed identical.
3. Create a throwaway localhost certificate/key and a tiny Node HTTPS static listener bound only to `127.0.0.1:8443`. Only `/one.html` and `/second.html` are eligible static paths, with no directory listing or request logging; only the first file was installed/used. The HTML article contained the exact generated snippet, with no substitution.
4. Attach Playwright to the existing CLI-owned browser over its privately captured CDP endpoint; do not launch another browser. Enable the target's CDP certificate-error handler, continuing only certificate errors whose exact origin is the disposable HTTPS origin and cancelling others. No global trust, security, cookie, CSP, DNS, or host changes.
5. Navigate the actual browser to the static HTML, observe normal messages/network/DOM, then narrow the viewport. Observe messages only; do not inject DOM, fabricate messages, intercept requests, or supply fake API responses.
6. Perform one bounded repeat/reload using the existing first-party stored opaque credential. Restore the iframe through the same normal Distribution form and close the browser.

## Actual browser evidence

First pass at 1280 × 577:

- Loader response: **200**.
- Exactly **one iframe**, in a real `DIV` immediately following the marked script anchor, not inside the script element.
- Loader API present; frame URL carried the normal fragment context.
- Observed normal parent-received protocol sequence: `ready`, `resize(282)`, `resume-issued`, `resize(502)`.
- Opaque credential appeared in normal parent first-party storage. The initialize message itself was not captured in the parent observer; successful remote initialization and credential issuance establish the normal round trip, not a synthetic message.
- Frame DOM was readable to the attached browser debugger, contained **11 buttons**, and had **zero alert elements**. No interaction was submitted. This is initialized readable UI evidence, not an independently asserted exact flow-card identity.
- Parent iframe rectangle and applied inline height both measured **502 px**.
- Changing viewport width to **640 px** produced an actual cross-origin resize message and a resulting iframe height of **528 px**.
- Initialization remote command returned **200**.

The first summary's CSP flag accidentally selected the loader response rather than frame HTML; it must not be treated as a CSP failure. The repeat's captured network records independently confirm **two actual embed HTML responses with status 200**, an ancestor policy explicitly containing the allowed parent origin, and **no conflicting X-Frame-Options**. No usable request-ID header was captured.

The repeat's initial storage check returned too early because the first pass had already persisted a credential. Its initial zero frame-response count/150 px measurement is an observation-timing defect in the disposable helper, **not an application mounting failure**. The subsequent actual page reload waited for a fresh `resume-issued` message and succeeded, with exactly one iframe. Repeat capture had no JavaScript exception or CSP/mixed-content error; its two failed requests were `net::ERR_ABORTED` around navigation/reload. The first pass's coarse summary contained one console-error category and one request-failure category; their original detailed capture was overwritten by the repeat, so their exact attribution is unavailable and is not asserted as benign or as a root cause.

## Source boundaries and root-cause status

Relevant current files, not proposed fixes:

- `src/lib/embed/administration.ts`: `buildEmbedLoaderMarkup` generates the async script with organization/conversation/placement attributes.
- `src/lib/embed/loader.ts:112`: frame fragment; `123–140`: ready/initialize and resize handling; `154–160`: real sibling container for script anchors; `177–178`: declarative scan.
- `src/routes/(org)/o/[organizationSlug]/(embed)/c/[conversationSlug]/embed/[embedLocator]/+page.server.ts`: resolves frame policy and emits the actual ancestor CSP.
- The same route's `+page.svelte`: normal fragment parsing, message listener, initialization command, credential issuance, and ResizeObserver height messages.
- The same route's `embed.remote.ts`: validated runtime command boundary.
- `src/lib/server/conversation-embed-runtime.ts:105–177`: embedded anonymous initialization, attribution, canonical state, and credential issuance.
- `src/lib/server/repositories/participant-conversation.ts:275–337`: the invoked `ensureParticipant` branch inserts an anonymous organization participant with **null memberId**, not an organization membership.

**Membership does not block this reproduction.** The embedded opaque-credential flow does not call the normal hosted authenticated membership resolver. No account, membership, or signup permission was needed. A selector, script-position, handshake, or resize defect is not established. Investigating the original host would require authorized observation of that actual integration and its effective policy; do not broaden policy or patch selectors on this evidence.

## Restoration and effects

- Original iframe form configuration restored exactly, excluding the expected changed `expectedUpdatedAt` concurrency value. Existing audit events/timestamps from the temporary update and restoration remain.
- Baseline and restored canonical form hashes (excluding concurrency timestamp) both equal `d3ec50f7c4dc1517307e4446f99a6149dbb049ebdd158eba0f9ffeff0662539a`.
- Temporary localhost origin absent again. Other QA iframes, source, description, channel, locator, and all other submitted fields preserved.
- No votes, answers, opinions, consent, composer submissions, reports/runs, queues/workers, provider calls, email, source/channel/grant/role/dataset changes, or remote Ghost writes were performed.
- Guest initialization can retain its normal anonymous participant, first-touch attribution, opaque credential, and card-exposure state. **Database unchanged is not claimed.** Reload uses the stored credential; no participant IDs or cookies were copied or forged. No organization membership branch was invoked. Baseline aggregate counts were not independently re-queried during this focused pass.
- Themis/English selection and grants were not changed. Original viewport was 1280 × 577; the original administration tab was not resized, and the disposable test tab was returned to that size before closing.
- CLI browser reported closed. Only the owned static TLS listener PID 42091 was signalled after its exact command was checked; loopback port 8443 subsequently refused connection. Existing app listeners were untouched. No leases acquired or retained.

## Private retest material

Private directory: `/tmp/juno-iframe-repro` (0700). Do not print or commit its raw files. Sensitive captures, certificate/key, and shell output were created privately (0600). Six tool-created helper source files initially had broader file modes inside that private directory; these were subsequently tightened to 0600. All retained files are now owner-only. This is a setup-process deviation, not an app change.

Helpers: `/tmp/juno-iframe-repro/qa.mjs`, `/tmp/juno-iframe-repro/repro.mjs`, `/tmp/juno-iframe-repro/server.mjs`. Private baseline/config/restoration artifacts: `baseline.json`, `config.json`, `update.json`, `restore.json`, `summary.json`. HTML and TLS artifacts remain private; the listener is stopped. Raw browser/network captures and CDP material are private and must never be tool-read or pasted. The saved CDP endpoint is stale after browser close. A retest needs a fresh normal CLI-owned browser connection and a newly authorized temporary origin update; running the fixture alone after restoration is intentionally not authorized.

## Final focused two-snippet and disallowed-port check — separate follow-up

**Latest result: two real sibling mounts PASS; two-frame initialized/resizing/reload acceptance FAILS in the current normal development app because client module loading exhausts browser resources. Exact-origin negative control PASS in bounded scope. No source patch made.** This does not erase the earlier successful single-frame initialization and resizing evidence, and it is not production/Ghost acceptance.

### Setup and actual observations

Only the existing two QA voting placements (`f9197dea-95dd-466c-abfd-0557f7f47b1b` and `706bf2c5-945e-43de-a457-4022cabe7224`) temporarily received `https://localhost:8443` through their normal owner Distribution forms. Canonical comparisons confirmed the exact additional origin and preservation of every other submitted field except concurrency timestamp. Both backend-generated async snippets were installed **unchanged**, together in one actual static HTML article. The existing private certificate/key were reused. Two tiny private static listeners bound only to loopback ports 8443 and 8444; 8444 was never allowlisted. Only `/two.html` was served, no directory listing or request logging. CLI-owned browser/CDP attachment and target certificate exceptions were restricted to those two disposable HTTPS origins. Read-only message observation did not manufacture messages or modify DOM.

**Allowed 8443:**

- Both scripts mounted exactly one iframe each, each in a real sibling `DIV` following its own script. Both frame-instance IDs were distinct. No duplicate mounts after the bounded reload.
- Actual loader and frame HTML responses were **200**. Both placements' frame policies explicitly allowed 8443, excluded 8444, and had no conflicting X-Frame-Options.
- The simultaneous iframe documents did **not reliably hydrate**. The captured final allowed-page state had two SSR loading shells (root content 282 px), **zero current ready/initialize/resume/resize observations**, zero buttons and zero alerts, and each parent iframe still at its default **150 px** rectangle with no applied resize height.
- First attempt: **1,703 `net::ERR_INSUFFICIENT_RESOURCES` request failures** (1,673 source-module, 11 Vite optimized-dependency, 19 other), followed by **four TypeError dynamic-module-import exceptions**, before any observed remote initialization response.
- One separate bounded repeat, including one actual normal reload, still did not reach two initialized frames. Across that repeat/reload capture: **2,566 `net::ERR_INSUFFICIENT_RESOURCES` failures**, six dynamic-module-import exceptions, four navigation `ERR_ABORTED`s; generated root client node `/.svelte-kit/generated/client/nodes/0.js` was identified in three import exceptions. These are request-event counts across attempts, **not unique tests or modules**.
- One remote initialization **200** occurred during the repeat before its final failed reload state. One pre-existing locator credential was present, not two independent credentials. This is **not** proof that both locators initialized or that a new second guest was registered.
- Because initialization failed, two-frame cross-origin resize isolation and successful initialized reload are **UNVERIFIED**, not passed. The earlier one-frame resize result must not be substituted for them. No source file/line can responsibly be assigned as the cause of this browser network-resource exhaustion. The generated root module is a failure boundary, not a diagnosed source bug.

**Unapproved 8444, checked afterward:**

- Same two unmodified snippets mounted two sibling iframe elements with distinct instances.
- Actual frame HTML **200** retained a CSP allowing 8443 and excluding 8444. The browser emitted a concrete **frame-ancestors CSP violation** and `net::ERR_BLOCKED_BY_RESPONSE`; this is not a timeout-only negative inference and does not require a fictitious HTTP403.
- Neither child was readable to the browser frame DOM check. **Zero protocol ready/initialize/resume/resize observations, zero stored credentials, and zero remote initialization responses** on that origin.
- Exact port distinction therefore worked. This negative case is supported by explicit browser CSP enforcement plus actual policy, but the requested simultaneous two-frame initialized positive control did not complete. The earlier single-frame initialized control remains separate evidence, not a fresh two-frame positive pass.

### Narrow actionable finding

The current sibling-container/locator parsing fix works for **mounting two generated snippets**. The new concrete failure is further downstream: the normal dev app's concurrent iframe client-module request graph triggers Chromium `ERR_INSUFFICIENT_RESOURCES`, causing dynamic-import failure before reliable hydration/handshake. The bounded normal reload did not cure it. Investigate the dev module-loading/resource boundary before changing loader selectors, ready/resize registry behavior, or weakening origin policy. No assertion about production bundle behavior is made. No app source was written.

### Restoration, cleanup, and evidence

Both original normal-form configurations were restored and verified exactly excluding `expectedUpdatedAt`; update/restoration audit events remain. Hashes for this follow-up use its own sorted-entry canonicalization and are not comparable to the earlier helper's hash format:

- First placement before = after: `717378c2f1b97b5ffcdca4e22917899cea39e41f224a8c4efa5fdda9c557dd52`.
- Second placement before = after: `7212409da473d9969c9475edddbfee3d8a8af5b8e385267347a1c2fcdfada421`.

Both temporary origins were removed; descriptions/source/channel/host/locator preserved. No votes, answers, opinions, membership/account/signup changes, grants, roles, source/channel creation, reports, workers, providers, emails, or external-site writes. No membership resolver branch was invoked. Normal guest credential/attribution/exposure side effects may remain; database unchanged is not claimed, and prior/follow-up observations are not summed as unique registrations.

Themis/English and grants were not changed. Test page used the captured original viewport; original administration tab was untouched, test tabs closed. **CLI browser CLOSED; both exact-owned listener processes stopped and ports verified closed; Root5184 UP; all ownership released, no leases retained.** All retained private files verified owner-only inside the existing 0700 directory. This follow-up's helper files were precreated 0600 before writing.

Private follow-up helpers: `/tmp/juno-iframe-repro/final-qa.mjs`, `/tmp/juno-iframe-repro/final-runtime.mjs`, `/tmp/juno-iframe-repro/final-server.mjs`. Evidence summaries: `final-first-runtime-summary.json`, `final-runtime-summary.json`, `final-boundary.out`, `final-restore-summary.json`, `final-cleanup-summary.json`; detailed network/body/config captures remain private. Do not print private raw files or reuse the stale CDP endpoint. Original Ghost integration, content submissions, report/return-to-voting, full provenance interactions, and production behavior remain untested.

## Read-only concurrent-module triage — existing captures only

No new runtime, browser, listener, configuration, or app-source change. Internally categorized existing private network events; only aggregates exported.

| Capture | Unique observed request URLs | Response/failure notifications | Paraglide unique URLs / failures | Phosphor unique URLs / failures | SvelteKit/Svelte unique URLs / failures | Client-app unique URLs / failures | Other-dependency unique URLs / failures | Other unique URLs / failures |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| First two-frame attempt | 2,176 | 4,348 | 1,647 / 1,648 | 5 / 9 | 42 / 8 | 56 / 25 | 420 / 13 | 6 / 4 |
| Separate repeat + reload + negative | 2,280 | 8,813 | 1,647 / 2,464 | 6 / 14 | 49 / 20 | 91 / 38 | 479 / 30 | 8 / 5 |

Failure columns count notifications, not unique modules or resource-only errors. Unique failed URLs overall: **1,257** first, **1,340** repeat. First capture had 6,071 total records because console/error records were included: **not 6,071 unique requests**. Repeated frames/reloads share URLs; totals are not additive unique tests.

Concrete correlation: the public generated `messages.js` reexports `messages/_index.js`; the latter exports **1,644 message files**. **All 1,644 were actually present in both captured request graphs**, not merely inferred from source. Unique exported message files with explicit `ERR_INSUFFICIENT_RESOURCES`: **1,222** first / **1,286** repeat. Thus generated Paraglide messages dominate the observed failed module fan-out. Phosphor had only **5/6 unique captured URLs**, despite the existing optimization/exclusion configuration; a huge icon-module graph is not supported here. Root `src/routes/+layout.svelte:2` imports the generated message namespace. This is an observed dev ESM graph correlation, not proof of production bundle behavior or a particular compiler fix.

Both captures contained **zero observed HTTP429 or HTTP500+**. No request-start events, request IDs, or timestamps were captured, so outstanding concurrency and exact wall-clock ordering are **unknown**. Before the first resource failure in capture insertion order, 204 Paraglide response records existed in the first capture (1,097 in repeat); response records were appended after asynchronous header reads, so this is **not reliable network-time ordering**. First capture had two actual frame HTML responses; repeat had four allowed-page responses across initial/reload plus one negative-page response. Together with two stable mounted elements at observed checkpoints, there is **no captured evidence of a duplicate-mount loop**.

Bounded next test, only if authorized: repeat the same two unchanged snippets once against an existing production-shaped built app, capturing CDP request-start/finish IDs and timestamps only. That would distinguish unbundled dev ESM resource pressure from a shipped-runtime failure without changing iframe logic. No such test was run here. Private aggregate artifacts: `/tmp/juno-iframe-repro/module-triage-summary.json` and `/tmp/juno-iframe-repro/module-export-correlation.out`.

## Postfix runtime attempt — blocked at authorized restart preflight

[Targeted official-plugin dev fan-out fix](iframe-dev-module-fanout-fix.md) is present in `vite.config.ts`: command-aware configuration selects `locale-modules` for serve and retains `message-modules` for production. **Postfix runtime has NOT been executed.** Read-only generation check still found **1,644 message-file reexports / 1,645 JavaScript files in the messages directory**; official six-locale regeneration has not been observed. Root5184 remains UP.

The authorized restart prerequisite could not be met safely:

- `scripts/dev-cli.ts` exposes auth/components/logs/sql/browser only, **no server restart/start/stop subcommand**.
- `scripts/dev-server.ts:66` starts Vite through `spawn('pnpm', ['exec', 'vite', 'dev', ...viteArgs])`.
- The package's standard background service points to `scripts/dev-service.ts`; its `start()` also explicitly spawns **pnpm**, and its `stop()` targets the registered process group with eventual SIGKILL. It was not invoked.

The runtime instruction explicitly prohibits those package-manager subprocesses and requires stopping rather than inventing a replacement launcher. Therefore **no server restart/stop, browser, TLS listener, iframe edit, generated-file edit, data mutation, EN/SK runtime smoke, or two-frame postfix trial occurred**. Prior configurations/restoration, closed browser, stopped fixture listeners, Themis/English/grants0, and released ownership remain unchanged; only Root UP was checked by a bounded ordinary GET. No lease acquired.

Minimal unblock: service owner reloads/restarts the exact existing Root5184 through its actual approved launcher so the official plugin regenerates locale modules, **or** provides/authorizes the exact non-package-manager restart mechanism for that registered service. Do not stop Root before an allowed restart path is established. This is a startup-authorization/tooling blocker, **not evidence that the targeted fix fails**. Earlier resource failures and negative-origin results remain historical runtime evidence, not a postfix result.

## Authorized installed-Vite restart — compiler regenerated; Node bindings block runtime

A later explicit authorization superseded the package-wrapper restart restriction: use installed Node24.22 and the installed Vite CLI directly, with no package manager or SDK launcher. **One controlled replacement was performed. No restart retries.**

Preflight privately correlated the actual listener PID **57796**, process group **57685**, and all seven group members' working directories with this Root worktree. No member listened on 5173/5183; ancillary listeners belonged to the same Root process group. The standard service PID metadata was stale (**206**) and was **not signalled**. Private stdout/stderr files and the replacement start script were ready before gracefully SIGTERM-signalling only the verified Root group. No force signal was used. After its accepted socket closed, the normal installed CLI started with strict port5184, the explicitly permitted `JUNO_ADAPTER=node` selection, and ordinary inherited process environment; no secret file/environment values were inspected or copied.

Replacement **PID/PGID 61334** owns the normal Root service. `.dev/server.pid` was updated to that PID with owner-only permissions; port configuration stayed5184. Normal CLI stdout/stderr are privately captured, not written as plain text into the unified NDJSON log.

**Official regeneration succeeded:** `messages/` now contains exactly **six locale JavaScript modules (cs/en/hu/pl/sk/uk) plus `_index.js`**, instead of 1,644 message modules plus index. `_index.js` has zero message-file wildcard reexports. No generated output was edited manually. This confirms the actual serve-mode plugin consumed the new configuration; it does **not** yet establish a browser request-count drop.

**Runtime blocked before browser/config changes:** ordinary Root SSR GET returned **HTTP500**. Private startup/request logs matched the exact safe failure category **DATABASE_BINDINGS_UNAVAILABLE** (`CONTROL_DATABASE_URL` and `ORGANIZATION_DATABASE_URL`). Public `src/lib/server/node-platform.ts` constructs Node bindings from process environment; `src/lib/server/db/env.ts` rejects missing database bindings. The newly selected Node path did not acquire the existing normal local database bindings automatically. No SQL, secret reads/copies, dotenv workaround, maintenance credentials, or fallback launcher was attempted.

Per the one-restart/config-failure stop condition, the new Root **listener is retained on5184**, but application SSR is **NOT healthy**; do not label the app operational merely because the listener is up. No fresh browser/TLS/config changes, guest initialization, EN/SK smoke, or mounted postfix pass occurred. Both original iframe configurations remain at the previously verified restored values. Browser remains CLOSED, owned TLS listeners remain off, identity/language/grants/data were not touched, and no lease is retained. All private artifacts verified owner-only.

Minimal recovery authority needed: permit **one recovery restart** of this exact installed CLI without the Node adapter override (normal default Cloudflare/local binding path), or provide the existing approved normal environment-loading service mechanism. Do not read/copy secrets or silently spend another restart. Root ownership metadata/new PID and private captures: `/tmp/juno-iframe-repro/new-root-owned.json`, `restart-result.json`, `postfix-bindings-summary.json`, `normal-root-stdout.log`, `normal-root-stderr.log`. Matrix/ticket were not rewritten because the requested mounted postfix result has not been verified. Earlier failure history remains intact.

## Verified postfix runtime — two hydrated frames, resize/reload, port denial, EN/SK

**Latest bounded result: PASS for the generated-snippet mount/initialization/resize/reload and exact-port denial scope.** The prior concurrent resource failures and startup recovery problems above are retained as history. This is not original Ghost, participant-submission, report-return, production-build, or all-ticket acceptance. [Source mitigation record](iframe-dev-module-fanout-fix.md).

### Honest startup recovery and health

The separately authorized recovery gracefully replaced only the exact owned Node-mode Root group61334. A pre-signal IPv4 socket check refused connection because that Vite listener used localhost's other address family; **no signal or restart occurred in that failed preflight**. Using the normal localhost address then allowed the one authorized graceful replacement. The installed Node24.22 Vite CLI ran `dev --port 5184 --strictPort` with only the artificial adapter override omitted from the inherited child environment. No package manager, SDK launcher, secret inspection/copy/export, database override, or source modification was used.

Normal default Cloudflare/local bindings restored application health. New normal Root **PID/PGID62915**, recorded in `.dev/server.pid`; port metadata remains5184. Ordinary unauthenticated Root GET **303**, and the final normal authenticated owner Distribution page reload **200**. This is actual application health, not merely a listening socket. The official plugin retained **six locale modules plus index**, with no manual generated edits.

### Actual two-frame positive control, HTTPS8443

Both existing QA iframes received only the exact temporary HTTPS8443 origin through normal owner Distribution forms; other fields/rules preserved. Two backend-generated async snippets were installed unchanged in the actual static HTML article. Normal CLI-owned browser, exact disposable-origin target certificate exceptions, real loopback TLS listeners, no DOM injection or fabricated messages/network responses.

| Checkpoint | Frames / unique instances | Credentials / unique credential hashes | Per-frame height = applied height = last own resize = root height | Ready / initialize / resume | Readable buttons / alerts |
| --- | --- | --- | --- | --- | --- |
| 1280-wide initial | 2 / 2 | 2 / 2 | 460, 460 px | all observed for each | 11 / 0 each |
| 640-wide narrow | 2 / 2 | 2 / 2 | 528, 528 px | all observed for each | 11 / 0 each |
| 1280-wide normal reload | 2 / 2 | 2 / 2 | 460, 502 px | fresh round trip for each | 11 / 0 each |

Each iframe occupied its own real `DIV` immediately after its marked script. Each observed protocol instance matched its originating frame; **zero source-index mismatches**. At reload the distinct 460/502 heights matched the corresponding frames' own final resize/root heights, rather than cross-delivering one frame's height to the other. Credentials compared only by private hashes and remained stable across narrow/reload; frame instances were newly distinct on reload, with **no duplicate mounts**. Four normal initialization remote responses **200**, four actual frame HTML responses **200**, no conflicting X-Frame-Options. No participant control was submitted. Two observed credentials are not a claim of two newly registered participants, and are not summed with historical guests.

### Actual exact-port negative control, HTTPS8444

Same HTML/snippets, but8444 was never allowlisted. Two iframe elements mounted, neither readable; explicit browser **frame-ancestors CSP violation**. Captured frame HTML **200** allowed8443 and excluded8444. **Zero ready/initialize/resume/resize observations, zero parent-origin credentials, zero remote initialization responses**. The initialized two-frame positive control had already passed before this negative case. No HTTP403 requirement was invented and no policy was weakened.

### Observed module-request delta and error categories

The postfix capture includes request-start events with per-page capture request IDs and wall-clock timestamps, not just terminal records. These IDs are local observation identifiers, not claimed server/CDP request IDs. Existing private capture was extended narrowly; no broad log collector.

- **Paraglide unique request URLs: 1,647 before → 9 postfix**; 36 start events across the allowed initial/reload and denied-origin page. The nine are the six official locale modules plus normal index/messages/runtime wrappers.
- All captured request starts: **2,574**; categories' unique URLs: Paraglide9, Phosphor6, SvelteKit/Svelte48, client-app91, other dependencies479, other8 (**641 unique URLs**). Repeated frames/reload request events are not unique modules/tests.
- **Zero `ERR_INSUFFICIENT_RESOURCES`, zero JavaScript exceptions, zero observed HTTP500+ or429** in the browser iframe window. Expected negative-origin CSP blocking is separate from application errors.
- Actual runtime therefore resolves the previously observed concurrent **dev ESM** resource-pressure failure in this bounded setup. Production keeps the source configuration's message-module branch, but **no production build/runtime was executed**.

### Representative ordinary chrome localization

Normal owner menu language interaction switched **English → Slovak → English**. At each step, `html.lang` and the actual administration Conversations/Settings navigation labels matched their corresponding public EN/SK catalogs exactly. All were readable. No settings save or catalog edit. Organization-authored participant content intentionally remained English; it was not treated as a chrome localization defect.

### Restoration and final state

Both normal iframe form configurations restored exactly excluding the concurrency timestamp; expected update/restoration audit events remain. Before/after hashes match for first `717378c2f1b97b5ffcdca4e22917899cea39e41f224a8c4efa5fdda9c557dd52`, second `7212409da473d9969c9475edddbfee3d8a8af5b8e385267347a1c2fcdfada421`. Original rules, source, channel, description, host, locator preserved; temporary localhost origin absent.

Final authenticated owner read **200**, English restored, original **1280×577** viewport. Browser **CLOSED**. Both exact-owned static TLS listeners gracefully stopped and their ports verified closed. Normal healthy Root5184 **UP**, new service PID/PGID62915 retained; no lease/ownership retained. Private artifacts all owner-only within0700 directory. No users/memberships, votes, answers, opinions, consent/composer submissions, reports/runs, sources/channels, roles/grants, settings, queues/workers/providers, external-site writes, or direct database operations. Normal embedded guest credentials/attribution/exposure effects may remain; **database unchanged is not claimed**. Aggregate baseline counts were not directly re-queried.

Private evidence: `/tmp/juno-iframe-repro/postfix-runtime-summary.json`, `postfix-aggregate-summary.json`, `postfix-chrome-summary.json`, `final-restore-summary.json`, `final-cleanup-summary.json`, `recovery-result.json`, `new-root-owned.json`. Detailed request/config/body/TLS/CDP artifacts remain private; do not print them. Original Ghost integration (including previously noted original-host404 limits), votes/answers, report/return-to-voting and full provenance interactions remain outside this pass. Matrix23/ticket23 now reference this verified bounded postfix result without erasing earlier failures.

## Actual cached BASE-v1 then modern-v2 browser verification

**PASS for the mixed-owner compatibility correction**, separately from the earlier dev-module fix. No application restart, adapter/environment change, package command, SDK launcher, mocked API, intercepted response, fabricated message, or application-source change.

Extracted the actual unmodified `EMBED_LOADER_SOURCE` String.raw body from Git BASE `15daacbb5e973af9bec81a4814aba90e7c93c474:src/lib/embed/loader.ts` into `/cached-v1.js`. SHA-256 `d9f3310375c5b97226bc96fa41434e30fb9d5e6809b9745a28dedecf6e7ffa0a`. The real HTTPS8443 HTML synchronously loaded it before two unchanged backend-generated async snippets. Both actual browser modern-loader responses matched the current extracted source hash `99171897d6ce1f8a1936691ef774f40a001a891d03aaed76407f73cc5a90d398`; a separate fresh ordinary response matched too.

The old frozen `window.JunoEmbed` existed before modern execution and remained the identical reference afterward. The Symbol-registry modern API was distinct. At initial1280, narrow640, and normal1280 reload: exactly two real sibling DIVs/iframes, zero SCRIPT-contained iframes, two distinct frame instances, two distinct credential hashes, 11 readable buttons and zero alerts per child. Each child emitted ready/resume; four actual initialization responses returned200 across initial/reload. Credential hashes stayed stable, instances changed on reload, no duplicate mount. Initial heights502/502, narrow528/528, reload502/460; applied frame heights matched child root heights. Own-source message indices were valid; zero JavaScript exceptions.

**Legacy signals are present:** two `juno:error` / `initialization-invalid` custom events per document, with observer stack attribution to actual `/cached-v1.js`. Zero nonlegacy custom errors. These legacy scan errors did not prevent modern hydration. This is not a zero-all-errors claim. An initial observation sampled one narrow frame before its resize applied; a bounded complete repeat explicitly waited for both528 heights and passed. Counts are not summed as unique guests/tests.

The old asset came from the disposable parent origin, not Juno's original asset origin. Modern URL resolution passes an absolute Root URL to its lexical mount; the actual unchanged legacy global ownership is exercised, but this is not an exact Ghost reproduction. Original Ghost404 and external integration remain outside scope. No8444 repeat because origin logic did not change; prior denial evidence remains separate.

Both configurations were temporarily changed/restored through normal Distribution UI only; exact restored hashes (excluding concurrency timestamp) are `717378c2f1b97b5ffcdca4e22917899cea39e41f224a8c4efa5fdda9c557dd52` and `7212409da473d9969c9475edddbfee3d8a8af5b8e385267347a1c2fcdfada421`. Other fields/rules/source/description/channel/type/locator preserved. Expected update/restoration audits remain. Authenticated owner reload200, html.lang=en; Root ordinary GET303, existing PID62915 untouched. Test page reset1280×577 then closed; original owner viewport was not modified. CLI browser CLOSED; owned loopback TLS listener gracefully closed and8443 refused connection. No leases retained. Themis identity/grants and all baseline domain state were not intentionally changed; counts/grants were not independently re-queried. No participant submissions, membership/signup, reports/jobs/providers or direct database operations. Normal anonymous guest credential/attribution/exposure effects may remain; database unchanged is not claimed.

Private evidence `/tmp/juno-mixed-browser/result-safe.json`, `result-private.json`, `final-safe.json`, `finish-safe.json`; detailed captures/helpers/TLS remain private. Privacy-process deviation: new tool-written helper source files initially had broader file modes inside0700; all were subsequently tightened0600 and verified. Captures, fixture assets, and shell redirects were created0600. A final ancillary owner-form check used an unsupported locator method after confirming owner200/en; restoration hashes independently passed. Its attached helper timeout was followed by successful normal CLI browser close. No broad release checks, commit or deployment occurred; candidate-wide release approval remains pending.





