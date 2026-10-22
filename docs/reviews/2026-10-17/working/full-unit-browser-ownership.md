# Full-unit browser ownership: private template, NOT executed

## Status and scope

Prepared ignored directory `.dev/full-unit-browser-ownership-6c28af86-df5c-4dd8-80ab-66e0ac891a93/`.
**Template and separately gated native smoke are ready for independent code review, not full-run authorization.**
No source snapshot, stage(), BrowserServer, Chrome, SQL connection, Vitest collection/run, compile,
sync, build, app server, auth, provider, Docker or E2E operation was executed. Only private-file
preparation, read-only hashes/static inspection, mocked lifecycle/API/spawn tests and tiny native
loopback HTTP/socket tests ran. Root app, tests, harness, metadata and other owners' files were not edited.

Read `AGENTS.md`, `docs/development.md`, the staging report actually located at
`docs/reviews/2026-10-17/working/full-unit-current-staging.md`, and the approved E2E orchestrator,
lifecycle, transport, native guards, workspace and descendant guard implementation. The orchestrator
was read, never imported. Original stage/driver were not modified; old driver SHA remains
`1baf40389bc892ffcdece44b501ad1e711487511c5b563ca13ff1256cc0e3d36`.

## Review artifacts and SHA-256

All paths below are under the new ignored directory:

| File | SHA-256 |
| --- | --- |
| `driver.mjs` | `27c1d696c6370ee4a80f9a9153d2db550fba996f4d113242b80f94daba427cc1` |
| `runtime.mjs` | `bd6371fd64e79ee38a81cef16e0afbb1838449f026547ee768d94529372024fd` |
| `native-smoke.mjs` (60 lines) | `d316ad818c2d8a7b661734d10c13313b8e2e6c4fd2e0e2856b82b782b03191a9` |
| `safe.guard-test.mjs` | `0d569f202af6a12a3a3a4610c8aa859f39989c181d0e3be754bb04254f5e0e69` |
| `pins.json` | `bec21f6846336b5c33baf1f17a5b0dd0a5830fe245246401843cb847176b3e79` |

`driver.diff` is the actual comparison against the unchanged old driver: **57 insertions, 19 deletions**.
`safe-tests.txt` retains the final safe-test output. `pins.mjs` verifies 250 pinned files before release
consumption/startup; pins include the template code, original and private borrowed helpers, installed
Playwright and Playwright Core trees, provider 4.1.10, tsx, Node and the existing Chromium headless-shell
binary. `make-pins.mjs` is a preparation-only hash generator, never called by runtime code. Regenerating
pins changes the review artifact; it is not authorization to accept dependency drift.

Borrowed helpers are byte-identical, not rewritten:

- lifecycle `ec3a57a7b9dcb72e7b7e98db4a1ba82120b249c02308a36fbb45f7137ecea438`
- transport `67ed25098de204fab647d90ecf264fd69d006565ac65e3db9aa535238f28a7bf`
- descendant guard `70aab74425619a223f83cdffebb0cea740abb18282baf2b748d10ee335961f75`
- workspace `c719ee312753d5550be7b586cbf4c1fc7ded587ea79060f46d770b14e1a919c7`
- reviewed Core `lib/coreBundle.js`: `9393fa79e1c67c74edc26b610d65a4f7ed73d345a762465cc88340a33a2454ac`

## Ownership change

Browser startup reserves a separate `OwnedRuntimeGroups` slot before `launchServer`, uses the approved
native HTTP factory capture before startup, registers the actual BrowserServer PID/API, validates a
random run-bound loopback WS path, and proves the captured HTTP endpoint. Startup is before importing
Postgres/connecting SQL/CREATE, so native startup failure cannot create databases.

`browserEnvironment()` is an explicit allowlist at the launch call itself, shared by full and smoke:
PATH, private HOME/TMPDIR/XDG directories, CI and the read-only existing-browser location/download-disable
flag. **No DB URLs, maintenance URL, auth secrets, provider tokens, DEBUG or NODE_OPTIONS reach Chrome.**
The full CLI environment remains separate because its existing PostgreSQL opt-ins require owned DB URLs.
Parent HOME/temp/cache settings are changed to private paths before SDK import/profile creation.
The explicit existing `chromium_headless_shell-1243` executable is pinned; there is no installation fallback.

Private Vite transformation changes exactly two anchors: own cache and `playwright({ connectOptions:
{ wsEndpoint } })`. Endpoint is not included in receipts or proof records. Inverse transform must
reconstruct original bytes. Test project definitions, includes/excludes, assertions, scheduling and
default timeouts remain unchanged. Installed provider declarations and implementation were inspected:
`connectOptions.wsEndpoint` is supported; the awaited `connect()` branch returns before either local
launch branch (dist/index.js lines 910–925). There is no failed-connect fallback to launch.

Each direct CLI also reserves a lifecycle slot before spawn and must prove its API-close/child-close
and process group independently. All inherit the exact approved controlled-descendant preload, which
forbids detached/shell/unreviewed launchers. Browser API close, separate browser PG, CLI PGs, captured
native HTTP close event and ALL accepted/upgrade socket close events must all complete before the
cleanup continuation can inspect database identity/sessions or execute a plain non-FORCE DROP.
No SDK-close-only or CLI-group-only inference remains.

`lifecycle.ndjson`, ownership/run receipts and smoke records live outside `workspace/`. Lifecycle
records are fsynced and schema-restricted, without argv/env/DSN/WS endpoint fields. Failure to record
runtime proof blocks destructive continuation. Cleanup uncertainty retains both DBs and the workspace,
including URL-bearing `.dev.vars`, Wrangler and Vite configuration; those files are no longer removed
unconditionally. No workspace removal is performed by this template.

## Safe verification actually performed

Direct pinned Node plus existing tsx, no package manager. Final run used an empty inherited environment
and private HOME/XDG/temp paths: **10/10 PASS, no skipped/todo/cancelled tests**.

Covered missing-release/no-write gates; exact configuration/inverse/project preservation; independent
CLI/browser/API/native/startup/interruption failure conjunction; failed durable proof; credential
stripping at the mocked launch call; reserved partial startup; real tiny HTTP idle AND upgraded socket
closure after `listening=false`; mismatched endpoint fail-closed cleanup; approved spawn guard with
MOCK spawn only; rejection of sensitive evidence fields. A separate read-only verification confirmed
all 250 pins. This is infrastructure safety evidence, not actual browser/SQL/suite coverage.

## Concrete remaining full-suite compatibility limitation

**Do not authorize the full suite from this template yet.** The reused approved descendant guard
blocks `child_process.fork`. Static inspection found installed Vitest 4.1.10's normal ForksPoolWorker
uses `fork(this.entrypoint, [], ...)` in `dist/chunks/cli-api.BK8pd4xc.js` lines 3083–3089 (entrypoint
`workers/forks.js`). Thus the template deliberately fails closed on that normal worker launcher.
It must not silently change pool/project definitions, omit the guard, or allow arbitrary fork/Chrome.
A separately reviewed narrow same-group Vitest worker launcher policy is required before full execution.
I have not broadened the approved guard or claimed successful full compatibility. Native smoke does
not invoke Vitest/fork and is independent of this limitation.

Fresh source capture is separately gated by `stage(releasePath)` requiring this UUID, recent issuedAt,
`authorizeSourceSnapshot`, `d10FinalReleased` and `noSourceWriters`. Missing release fails before writes.
No stage.json/workspace/snapshot exists yet. After the final d10 release, parent must independently
review this artifact, resolve worker policy, explicitly authorize capture, and reconcile the complete
current inventory. Supplied 177 files / 141 server / 36 client / 54 untracked / 20 PostgreSQL files and
APP281/source28client results are context, not observations or certifications by this template.

## Separately gated one-native-browser smoke plan (NOT RUN)

Exact entry: `native-smoke.mjs`, SHA in the artifact table above; 60 lines.

1. Parent inspects that file, runtime, unchanged helpers, installed Core/provider and pins.
2. Parent separately supplies a recent release with this UUID, `authorizeOneNativeSmoke: true`,
   `authorizeOneFullSuite: false`, and `smokeSHA256` equal to the exact reviewed smoke SHA above.
3. Missing/invalid release fails before writes; valid release consumes an exclusive smoke receipt.
4. Invoke only through pinned Node with the existing tsx loader; do not use a package manager.
5. Smoke allocates private HOME/XDG/temp paths and the minimal browser environment above.
6. Exact shared parent-owned startup reserves slot, captures HTTP, launches one existing headless
   browser and registers its independent PID/API; no app process or database is involved.
7. Connect one Playwright WebSocket client; reserve its close before connect can partially fail.
8. Open one context/page, navigate only to `about:blank`, verify URL, close context/client.
9. Finish the same lifecycle/native transport helpers; require separate PG/API/native HTTP/all-socket
   completion, not just BrowserServer.close(). Durable records contain no WS endpoint or credentials.
10. Preserve private evidence/resources on uncertainty. Signals interrupt startup fail-closed.
11. Parent reviews native smoke results before any source snapshot/full-run request; no smoke result
    grants full-suite permission, no automatic retry/full run is wired, and none has been performed.
