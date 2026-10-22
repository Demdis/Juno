# Single authorized native diagnostic invocation — FAIL before consumption

## Decision

**Exactly one invocation of the authorized c594 smoke entry was made. It returned FAIL before the exclusive consumed receipt and before native startup. No retry was made. The one-invocation authorization/release is SPENT by policy even though the artifact did not create a consumed receipt. No full-suite or E2E permission follows.**

Authorization was explicit for the exact artifact below; the subsequent clarification made the actual caller's **ten-key** launcher environment normative. Read the canonical working fallback review, fallback remediation, diagnostic candidate and startup audit, `docs/development.md`, and the actual caller, early-child observer, runtime, pin verifier, diagnostics and unchanged lifecycle/native-transport helpers before execution.

| Binding | Value |
| --- | --- |
| Identity | `c5943d44-6a3e-4321-9f8e-47ac7e3495aa` |
| Entry | `.dev/full-unit-native-fallback-c5943d44-6a3e-4321-9f8e-47ac7e3495aa/native-smoke.mjs` |
| Entry SHA-256 | `a394dbef4dcd283a180309fe3d4846ebff69a335e572ebfae91d2193e332ce8a` |
| Manifest SHA-256 | `1596ff502fc0775fda0567c42814622b2d32f87cdd35b7e223ce416fc18ae561` |

## Actual invocation and retained evidence

- Started **2026-10-18T16:29:53.167728Z**; ended **2026-10-18T16:29:55.344748Z**.
- Exit **1**; monotonic elapsed **2.176916625 seconds**.
- Stdout exactly fixed `FAIL` plus newline (**5 bytes**); stderr **0 bytes**.
- Launcher PID **47606**, retained solely as launcher identity, **not** a browser PID or a group-cleanup target.
- **One** direct invocation; no second entry invocation, invalid-gate retry, test invocation or alternative browser launch.

Ignored evidence base: `.dev/full-unit-native-fallback-c5943d44-6a3e-4321-9f8e-47ac7e3495aa/execution-evidence/` (0700). `before.json`, `after.json`, `result.json`, `stdout.private` and `stderr.private` are mode 0600. They retain selected metadata, exact pin observations, timestamps and fixed output privately. The one-use orchestration source is `.dev/native-diagnostic-execution-c594-once.py`; it must not be rerun. The fresh exclusive mode-0600 release is `native-smoke-release.execution.json` under the candidate base; preserve it but do not reuse it.

The release was created with exclusive creation immediately before invocation and exactly six keys: `id`, `authorizeOneNativeSmoke: true`, `authorizeOneFullSuite: false`, `smokeSHA256`, `pinsSHA256`, and a current `issuedAt`. No extra authorization field was supplied. No preexisting consumed receipt, lifecycle journal, private diagnostic, smoke runtime directory or execution-evidence directory was present.

The launcher used `/usr/bin/env -i`, installed `/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node`, and the existing absolute tsx loader at `node_modules/.pnpm/tsx@4.23.12/node_modules/tsx/dist/loader.mjs` under the repository root. Its supplied environment exactly reproduced the caller's ten-key dictionary: PATH, HOME, TMPDIR, three XDG paths, CI, TSX_DISABLE_CACHE, PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD and PLAYWRIGHT_BROWSERS_PATH. Private HOME/temp/XDG paths were the exact caller candidate directory; TSX_DISABLE_CACHE was 1. No LANG, PWD, NODE_OPTIONS, shell-enriched/inherited keys, admin, DB, auth or provider keys were supplied. The launcher environment was not printed.

## Phase, classification and confidence

**Sanitized category: pre-consumption entry/gate rejection. Phase: before receipt/native-startup reservation. Errno: unavailable. Specific root cause: undetermined.**

After return, exact-path checks found all of these absent:

- `native-smoke-consumed.json`
- `lifecycle.ndjson`
- `diagnostic.private.json`
- `smoke-{home,tmp,cache,config,data}`

The fixed-output entry swallowed its pre-body exception without retaining a diagnostic. Thus there are **no separate primary/cleanup/observation diagnostic arrays to classify** for this invocation, and no journal rows. This is an evidence limitation, not an empty-array success claim. No raw SDK error, capability URL, argv, browser log or private diagnostic was dumped.

The reviewed caller creates its receipt before importing the runtime/SDK and before creating smoke directories, reserving ownership or invoking native launch. The observed boundary therefore supports **high confidence that this invocation did not enter the native-startup body**. It does not identify which pre-consumption validation/entry operation rejected. External hashing passing does not prove the caller's own runtime checks passed. No repair, environment change, timeout change, source edit, pin regeneration or diagnostic reinvocation was used to discover the discarded exception.

## Native and cleanup reconciliation

No `spawn-retained`, API-attached, SDK-resolved, native-proven, page-complete or cleanup-pass evidence exists. No validated native browser PID was recorded. The launcher PID was never treated as Chrome. No browser process/group scan or signal was performed.

The static authorized body permits only one BrowserServer, one WS client/context/page and `about:blank`; none of those runtime milestones was reached/proved here. This is **not** a successful native smoke or proof that the native early-child observation, API-first cleanup, exact-PG stop, HTTP close and every accepted/upgraded socket latch work on this machine. Their conjunction remains unexercised by this invocation. In particular there is no basis to claim page completion or native all-closed events from a gate failure.

For this invocation, the reviewed pre-receipt control flow and absent startup artifacts indicate no owned native startup resources were created by the smoke body; there was no recorded exact browser PID/group requiring post-failure checking. This limited conclusion is not a global OS/browser-absence certificate, historical closure proof, or certification of unrelated resources. All artifacts were preserved, including the prior failed smoke and its unresolved historical proof obligations. No broad kill, guessed PID cleanup or destructive action occurred.

## Before/after integrity scope

Independently rehashed **270/270**, old **260/260**, and original **250/250** pinned paths **before and after** the invocation. Verified unchanged subset relationships and all three existing manifest hashes, without regeneration. The old manifests remain `4ac38eaba467b4b46baa5af4cb3cd46a1dd12fdd6b1ab80865bbdd9748e2d431` and `bec21f6846336b5c33baf1f17a5b0dd0a5830fe245246401843cb847176b3e79`. Existing executable availability, canonical paths and executable/hash pins were checked before execution. Pinned-file size, modification time, mode and inode observations also matched before/after.

Selected current metadata observations matched before/after for `package.json`, `pnpm-lock.yaml`, `svelte.config.js`, `vite.config.ts`, `.git/HEAD`, `.git/index`, `.dev/auth.json` and `.dev/agent-browser-state.json`, recording absence where applicable. Auth/browser-state contents were never read or hashed; only metadata was observed. These are **selected current observations only**, not a historic Root integrity or full-tree/concurrent-writer claim.

No core ledger was edited. No app navigation/contact, originalRootAuth/current CLI profile use, root browser ownership, SQL/admin/migration/DDL, source snapshot/stage, Vitest/prep/sync/build/Wrangler/E2E, provider/install/package-manager/Docker operation or commit occurred. The supplied Root9f closed/restored/Themis-EN disposition was respected, not re-exercised or independently certified.

## Remaining work and authorization boundary

The present failure's discarded pre-consumption exception remains unknown. The original first failure's initiating cause remains lost; this result does **not** explain it. Native compatibility, early PID observation, readiness/page flow and complete native cleanup remain unproved. Any investigation beyond read-only retained artifacts or any new invocation requires separate direction/authorization; this release is spent and must not be reused despite the absent consumed receipt. There is no automatic E2E/full-suite continuation.
