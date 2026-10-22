# Focused E2E browser-cache fix

## Disposition

**READY_FOR_INDEPENDENT_CACHE_FIX_REVIEW.** This is a source/memory/metadata result, not permission for actual E2E execution. Parent must independently review before separately authorizing the first owned-resource attempt. Prior NO_E2E_RUN smoke history remains unchanged.

Candidate HEAD: b865449219fe04c546650c62bf36c90fb40041e2. Private evidence: /tmp/juno-browser-cache-fix-private. No commit or deployment was made.

## Exact bounded source changes

Seven existing paths changed within the previously approved 17-path infrastructure scope; no new source path was added.

- **scripts/lib/e2e-lease.ts:** RuntimeLease adds the nonsecret browserCachePath field. validBrowserCachePath checks absolute normalized paths, rejects control characters and broad shallow/root paths, and is used by runtime-lease validation. Existing identity, database URL, token, private-file, ownership, and permission checks remain intact.
- **scripts/lib/e2e-runtime.ts:** resolveBrowserCache captures either the standard explicit PLAYWRIGHT_BROWSERS_PATH input or the original platform-standard managed-cache location before private HOME construction. It requires an existing directory, canonicalizes it, and refuses the original home or its ancestors. Unsupported platforms and unavailable caches fail explicitly. validateBrowserExecutable requires the public API's exact expected executable to resolve inside the canonical cache, be a regular file, and pass execute-access checking. Missing pinned revisions remain a blocker; there is no other-revision search, download, executable override, or revision substitution. preflightBrowser uses the normal Node executable and public @playwright/test Chromium executablePath metadata in a fresh process with the exact environment constructed for parent Playwright. No Playwright import-cache assumption or browser launch is involved. buildEnvironment's input type is narrowed to the field it already uses; its environment values are unchanged. playwrightEnvironment adds only the validated cache key. Worker expected-lease serialization excludes only the new cache field so the application does not receive it.
- **scripts/test-e2e.ts:** Normal adapters include cache resolution and metadata preflight. After argument/config guards, cache resolution precedes workspace creation; metadata preflight follows private workspace creation and precedes the local Docker socket check and all Docker/resource operations. The resolved path is recorded in the private lease. Existing resource creation, preparation, build, credential, cleanup, and signal boundaries remain otherwise unchanged.
- **playwright.config.ts:** use.channel selects standard chromium, keeping ordinary headless behavior and aligning actual full Chromium selection with public executablePath metadata rather than assuming the separately cached headless shell exists. The cache key is removed from the existing environment passed to config-time Docker inspection. No arbitrary executablePath or launch-options override was added; trace, screenshot, video, server-reuse, and isolation settings remain unchanged.
- **scripts/lib/e2e-runtime.spec.ts:** Existing fixture/controller doubles gain the new field and preflight adapters. Nine additional cases exercise invalid cache inputs before resource adapters, unavailable cache, pre-resource Chromium failure, exact private preflight environment, containment/symlink rejection, absent pinned executable, execute permission, unchanged cache-directory modification time during metadata validation, and cache exclusion from build/runtime environments. Existing worker expected-lease assertion retains equality for every old field and additionally excludes the new cache field.
- **scripts/lib/e2e-lease.spec.ts; scripts/lib/e2e-config.spec.ts:** Existing fixture construction gains only the new cache field. No old safety assertion was removed.

No package, dependency, Vite/Kit guard, endpoint, feature repository, schema, migration, worker, localization, or old 146-path source change was made.

## Read-only cache and environment contract

The cache is shared read-only binary input, not an owned lease artifact. Cache handling uses path resolution, stat, and execute-access metadata only. It never creates, chmods, writes, copies, links, downloads into, deletes, or cleans the shared cache. Synthetic unit-test cache files exist only inside private disposable test directories. No original browser profile, saved authentication state, or storage state was accessed.

Parent Playwright receives the existing build allowlist plus DOCKER_HOST, JUNO_E2E_LEASE_FILE, and only the new PLAYWRIGHT_BROWSERS_PATH key. Its strict validator requires the exact constructed values; unrelated inherited variables remain refused. Private HOME and TMPDIR remain unchanged. Existing normal Playwright contexts remain nonpersistent; no profile reuse was introduced.

Build, Wrangler runtime, embed, bootstrap Docker, and cleanup constructors do not receive the cache key. Config-time Docker inspection explicitly filters it out. Parent Playwright/build still receive no database URLs, passwords, lease token, authentication secrets, or Hyperdrive credentials. The application expected-lease value excludes browserCachePath. No full lease or cache path was added to reporter/config metadata.

## Actual verification

Pinned tools: Node 24.22.0; pnpm 11.21.0. Private check children used the parent-approved absolute Node executable, pinned tool PATH, private HOME/TMPDIR, the designated Corepack cache, COREPACK_ENABLE_NETWORK=0, and GIT_OPTIONAL_LOCKS=0. No installation, dependency update, SDK copy, private SDK import, replacement loader, or harness was used. CLI stdout/stderr was shell-redirected privately before execution; private helper/output creation used restrictive permissions.

The initial helper stopped before checks because its own restricted PATH omitted Node. This was not a dependency absence; no production environment builder was changed to compensate.

The first actual scoped check invocation measured **112 passing / 1 failing tests, five files**. Its new cache test compared a canonical path against a macOS temporary-directory alias. Scoped lint also rejected a control-character regex, and project types found the newly added resolver's missing terminal return. The bounded corrections canonicalized the synthetic test directory, used character-code validation, and returned the terminal rejection. The cache key was also explicitly excluded from config-time Docker and application expected-lease forwarding.

Final focused recheck, justified by those actual new-code errors:

- **113 tests passed; five files passed; zero failures.** This comprises the existing 104-case suite plus nine new cache cases. The same five normal server-project memory specs were selected; no whole suite, browser-project suite, retries flag, skip change, or assertion weakening was used.
- Scoped Prettier completed successfully for the seven modified paths.
- Scoped ESLint passed.
- Normal project type check passed: **zero errors and four existing warnings**.
- Public pinned full-Chromium metadata/filesystem precheck: **AVAILABLE=true**, exit zero. It ran in the same constructed parent Playwright environment with private HOME and the validated explicit cache. The first actual checks and final checks each performed metadata-only preflight; neither launched Chromium. This proves availability only of the exact pinned full executable selected by the standard Chromium channel, not headless-shell availability or runtime launch success.

No remaining cache-revision availability blocker was observed. Application/runtime compatibility remains untested.

## Source binding and preservation

Initial before.json was compared with the authoritative independent whole-after.json, not a newly invented baseline: all 163 file hashes, HEAD, binary index hash, serialized staged entries, and 998-entry count matched. The recovered immutable reference remains /tmp/juno-independent-1622.xUH6Np/fresh-before.json, SHA-256 4eebd073d628713ba6f030b19596225c62c7a9a2ce2a9ae823272f8655e44fbd.

Final captures retain full current porcelain with all untracked files, all captured source hashes, HEAD, raw binary index copies/hashes, and NUL-delimited staged entries. Candidate still has the same 163-path set and status; only the seven approved cache paths changed bytes. All 146 immutable baseline files match their authoritative hashes. All nine frozen Root schema/migration files match the authoritative reference. Candidate HEAD/index/entries and 998-entry count remain unchanged. Normal textual Candidate porcelain also matches the authoritative reviewed status.

Across this resumed verification interval, Root HEAD, binary index, serialized entries, entry count, complete captured status, and captured files were unchanged before final report replacement. This report is the only intentional Root write. The earlier initial partial report was written before resumed verification. No historical Root preservation or actor attribution is inferred; historical sixteen-entry drift and concurrent changes remain UNKNOWN/OPEN and were not reset or repaired.

Final modified-file SHA-256 bindings:

- playwright.config.ts: 321552f273d2f20d5c3cc8bf35dbd33e812506a72e8790b1ac8768318be8ce6b
- scripts/lib/e2e-config.spec.ts: ee7b1534f592ca4cc5c685edb5a7d38eb970662390432c29f2f86e46a4c80fdf
- scripts/lib/e2e-lease.spec.ts: 8eedc6a148bb0238a9eda143a70a9cbe9d8010b255d3284e51fc372550b50e08
- scripts/lib/e2e-lease.ts: 9bf7315d018bc3bdd8adec66296535b46e13d454792465098acaf3f06d189848
- scripts/lib/e2e-runtime.spec.ts: 5f43831b76ad056837e438364ec9cebc2313625b6d301f837d999d9a00dfa4d9
- scripts/lib/e2e-runtime.ts: 59e3d2465cafe8891f4991456302c2b9fab784b4e5d6e7deafc216d6bf66eec9
- scripts/test-e2e.ts: 4928a21985a4c4899b7a4d95e4249c9b289db63983cc4724aeae18e812e104fe

## Execution limits and remaining gates

Actual controller/resource invocations: zero. Actual E2E attempts, browser launches, Docker operations, PostgreSQL connections, SQL, migrations, fixture applications, application builds/servers, provider/mail operations, jobs, and workers: zero. Controller tests used injected doubles only. Source/resource ownership and database guards were not relaxed to obtain this result.

Parent independent source review and separate real-resource authorization remain required. Actual Hyperdrive representation, application readiness, browser behavior, authentication, migrations/fixtures, and real teardown are not proven by these checks. No E2E acceptance, full-ticket completion, release readiness, saved-auth byte equality, or overall privacy-clean claim is made. Prior process/privacy deviations, historical HTTP-cause uncertainty, and Root-drift attribution remain OPEN. This continuation also retained tool-level edit/read diagnostics as process limitations rather than claiming a clean historical record.
