# Final independent bounded E2E safety re-review

## Decision: APPROVE one LOCAL isolated execution, subject to coordinator authorization

This is safety-review approval, **not execution authorization**. No application build, browser,
application server, PostgreSQL connection, migration, fixtures, database drop or E2E run was performed
by this reviewer. No source fixes or commits were made. Other owners' private full-Vitest work and
5184 browser runtime were not touched; neither 5173 nor 5183 was contacted or stopped.

Scope: independently review the released native-transport and workspace-copy corrections and their
integration into the previously reviewed ownership model. The prior BLOCK summary was available in
`scripts/verify-isolated-e2e.md` and `working/implementation-progress.md`: BrowserServer process
completion did not establish HTTP/WS completion, and recursive copy included ignored/generated files.
This review supersedes those two blockers for the fingerprinted implementation below. It is not a
claim that the original reviewer identity/session was restored.

## Actual implementation findings

- Read AGENTS, development guidance, harness documentation, runner, lifecycle, native transport,
  workspace helper, all three guard files, runtime preload, managed endpoint/config, global setup,
  placement suite and Vite config. Rechecked changed integration rather than redesigning previously
  accepted DB/telemetry/ownership boundaries.
- Independently read installed Playwright 1.62.1 `coreBundle.js`: launchProcess at 8898 uses POSIX
  `detached:true`; BrowserServer implementation at 56800–56877 exposes the actual process and
  delegates close to browserProcess.close. Its onclose calls server.close without awaiting it.
  PlaywrightServer.close at 56722 awaits WSServer.close, whose 10043–10064 path awaits WS disposal
  then native HTTP close. At 9962 it creates the HTTP server through createHttpServer; at 8485
  that helper accesses the live `http` module's createServer property, imported at 8561.
  Thus the temporary public factory wrapper captures the actual installed transport, not an
  unrelated mock or an undocumented Playwright field. The installed hash matches the runner gate.
- The wrapper attaches native server-close and every accepted socket-close latch before returning
  the server. Its connection ledger includes upgrades. It records literal-loopback listening
  address and demands exactly one server matching the actual WS port. Restoration is in finally
  and synchronizes builtin ESM exports. Missing/multiple/mismatched/error/partial/interrupted
  capture cannot yield positive native ownership proof.
- Native shutdown is independently registered before launch. It uses the saved native close,
  destroys accepted/upgraded sockets, and awaits creation-time server and socket close events.
  Neither `listening=false` nor BrowserServer's close promise/event is substituted for that proof.
  The lifecycle bounds native waiting; failure/timeout withholds DB/workspace cleanup. Late capture
  receives best-effort shutdown but does not remove uncertainty. API/group failures still attempt
  native shutdown. Cleanup remains an AND of every registered process group/API handle/native
  handle plus absence of interrupted or unresolved startup.
- Source copy now enumerates Git tracked plus nonignored untracked paths, filters the explicit
  allowlist, copies current modified bytes, omits tracked deletions, rejects nonregular files and
  leaf/ancestor symlinks, excludes private/hidden artifacts and generated Paraglide, and hashes
  actual copied bytes. Complete source manifest is checked after copy, after build before CREATE,
  and after the suite. This removes the recursive ignored-file ingestion problem. The dependency
  symlink is separately controlled, not a general permission to dereference source symlinks.
- Runner still gates before side effects, builds privately in optimized production NODE_ENV/test
  mode, strips inherited service credentials, proves the fresh build, atomically creates only fresh
  run-owned local DBs, proves both runtime Hyperdrive names/markers before fixtures, uses managed
  browser connectOptions and no Playwright webServer launch, and drops only the successful CREATE
  ledger after the full shutdown conjunction. No name/port-based kill or existing-DB fallback.
- Six placement cases use managed fixtures and real loopback backend; only outer HTTPS documents
  are fulfilled. This is not proof that HTTPS-to-loopback behavior works in Chromium yet.

## Independent checks actually run

```sh
pnpm exec tsx --test scripts/verify-isolated-e2e.guard-test.ts scripts/isolated-e2e-lifecycle.guard-test.ts scripts/isolated-e2e-native.guard-test.ts
```

**31 passed, 0 failed, 0 skipped**, exit 0. These comprise 23 earlier mock/config/source guards
and eight new native/copy guards. The new guards exercise real ephemeral loopback HTTP listeners,
accepted idle and upgraded TCP sockets, close-in-progress, bind failure, partial/late/mismatched
capture, and temporary Git repositories with modified/untracked/ignored/symlink fixtures. Their
process/API entries are mocked; they do not prove OS process termination. Native close-event and
socket-close assertions are real, not merely assertions that a mock close function was called.

Also independently passed:

- Standalone `tsc --ignoreConfig --noEmit --target esnext --module esnext --moduleResolution bundler
  --types node --esModuleInterop --skipLibCheck` on runner, lifecycle, transport, workspace, three
  guard files, isolated-env and Playwright config.
- ESLint on the same runner/lifecycle/transport/workspace/three guard TS files.
- Focused `git diff --check` on harness/config/E2E paths.

Disclosure: additionally including the CJS preload in ESLint produced three
`@typescript-eslint/no-require-imports` errors on its required CommonJS imports. This is not a
native-ownership safety flaw; no blanket lint-pass claim is made for that CJS file. No source was
changed to suppress them.

## Authorization gate — do not execute from this review

Only after the coordinator separately authorizes fresh local DB creation/migration/fixtures,
private build, owned runtime/browser startup and cleanup, the exact command for **one** local run is:

```sh
JUNO_E2E_EXECUTION_APPROVED=independent-safety-review-complete \
JUNO_E2E_COORDINATOR_AUTHORIZED=fresh-local-e2e-approved \
pnpm test:e2e
```

No extra CLI arguments, unmanaged server/browser, shared build, real credentials, populated DB,
or port/name cleanup fallback is approved. Coordinate with the current sole 5184 runtime owner.
Changed safety-critical source or installed Playwright requires renewed review; do not update its
hash merely to bypass the gate. Treat ownership/proof/cleanup failures as abort-and-preserve, not
permission for broad cleanup. A failed first run does not authorize retries or alternate launchers.

Actual private compilation, Wrangler/workerd environment precedence, fixtures/migrations,
Hyperdrive behavior, OS descendant termination and browser cleanup remain **first-run proof**, not
established facts. No Hatchet/Python/queue/clustering, live provider, email or production Sentry
coverage is claimed. This is not an OS-level network sandbox certification.

## SHA-256 manifest

Snapshot of reviewed harness/contract and associated execution inputs; not a claim to have re-audited
all application or migration contents. Runtime additionally records/checks its complete source-copy
manifest. The review document itself is intentionally outside this manifest.

```text
0b4faad534104662a38f5df562623cba609c37244db1c80b9c9dde45664f7d78  AGENTS.md
cad1ff636b204b9ce77ad3f9e2512be694ef6b6a3933d8962a95c7b4953e1f35  docs/development.md
cdd09dd094da5d72794beaf121cbb8d90dccc3668a73288d1f7135bdb603ab73  drizzle.control.config.ts
70a913e468a0bb82bc464306a4dd94d7607e19da243ee62394d290d09badbe05  drizzle.organization.config.ts
a069e8b197e6e2d75fd2134009bdebd4906193c1371e80009b5d2f1ee243b1a7  fixtures/control/development-conversation.sql
1d89806c895bc48e28e84fdc74b9beea5f7aa58d3c9a058cba36f1cc5219a3f6  fixtures/organization/development-conversation.sql
ba35371a65c42c501225898a42e908a618141c2e785663be57249fb27597aaa9  fixtures/organization/e2e-conversation-embeds.sql
9393fa79e1c67c74edc26b610d65a4f7ed73d345a762465cc88340a33a2454ac  node_modules/.pnpm/playwright-core@1.62.1/node_modules/playwright-core/lib/coreBundle.js
fd527b1c174dc8b11a41874ce123ccd7065ef48671a603e1b9b62ba9d90dda79  package.json
93bd85f48ff07d99df20a73c041aa427572adbb8b4967009dcf9bb836c2848b2  playwright.config.ts
854da65efc9db7a9fe3b9fd9d1113e32bdcf4be6988577126b5bd65a5d5b80a9  pnpm-lock.yaml
9696341032069df6be75880b6e53a25a5eb7abcde610d47c82fd3656a6856887  scripts/isolated-e2e-lifecycle.guard-test.ts
133ac0470d0fdc24c3b84be552fe4cfce1e4eb6339c4ae836976b8286f921205  scripts/isolated-e2e-lifecycle.ts
67063f7fedafbfadb13b6f1894816112a0bff9ccf775b9be4c7f0e949b4bcb22  scripts/isolated-e2e-native.guard-test.ts
33a1fd2d1d7600bf0f311db28f03e369ff54606f6acd5aa62257775e576a7158  scripts/isolated-e2e-runtime-guard.cjs
55250a84d799472cc52a81f52982be7dc0e2169ab0697484fe8a81c5fb214b1c  scripts/isolated-e2e-transport.ts
f0aa606c1d0885a8c33babd9c5f04f8c9dea3ea34fdacaa6597bcd6e001fa1f2  scripts/isolated-e2e-workspace.ts
fa7305c722a6937d2d5511818cc68ad2702c510701a3fe7d43d43d4b5773ee56  scripts/verify-isolated-e2e.guard-test.ts
9cdfbf815c61333fc6be5e5ee96ea53b89d203fba56707c69d94097a881e19ea  scripts/verify-isolated-e2e.md
817e6b8977a0df55c2c0d6f38c7107e9441f089f056d2d8db554b3003455cd4d  scripts/verify-isolated-e2e.ts
3d3fb2c839528ffc027f1d5b2e9c9a006ef5a7bfa2a9450fda09af30a41fb703  src/lib/sentry.ts
7d702ffd3ef267e66856851e84948e13e6876bb3d629be160409985a83652084  tests/e2e/auth.e2e.ts
34904240fd6967ada65746641a0601bd980b1329d9023464bd31c47263df0ee0  tests/e2e/conversation-embed.e2e.ts
7c6461e2e1ee0e37319e0beb75d560cb6193c00d5ec2ac183b7fd3c3766b99dc  tests/e2e/conversation-placement.e2e.ts
7e34062840a76c9319fc77b4cb4a61a77f231d74800001caff6f55828f97f129  tests/e2e/embed-host-server.ts
0a49a022808a4d5141f16163eae16074629f842dd5911962df2a9b883a8d004b  tests/e2e/global-setup.ts
774dc5cbc48498e9387b982ec192366a3f3139291e3f9514b9686dbf19d5dae8  tests/e2e/home.e2e.ts
c6faf62ed345c4da869946aa8513926b702b7dce21dd5df5744d26c614a188e3  tests/e2e/isolated-env.ts
658129d5addc351bd2bb2c947925a73c3e65c3fa3e418e82e88422d992551a60  vite.config.ts
293b0953ba101bc166dacb2566d6722406d21955651d13c0a96ea12f28aa9b0e  wrangler.jsonc
```
