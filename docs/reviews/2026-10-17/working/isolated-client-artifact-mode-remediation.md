# Isolated client artifact-mode remediation — UNAPPROVED

## Decision, scope and ownership

**Narrow remediation prepared and final read-only verification passed. UNAPPROVED: independent review of these exact new bytes is still required. No SOURCE staging, client execution, server execution, full-suite execution or Native permission is supplied by this report. No client PASS is claimed.**

Root: `/Users/beowulf/code/demdis/juno`.
New candidate UUID: `0ed14480-486d-4d8c-97bc-b671f6e0452e`.
New ignored private candidate directory, abbreviated `D`:

`/Users/beowulf/code/demdis/juno/.dev/client-unit-0ed14480-486d-4d8c-97bc-b671f6e0452e/`

This is the bounded correction for **B1 — raw result/collection JSON modes depend on ambient umask** in the full canonical [isolated-client-suite-safety-review.md](./isolated-client-suite-safety-review.md), against predecessor `682dbb13-3618-45b8-9d2d-d248b72659bf`. The full canonical [isolated-client-suite-preparation.md](./isolated-client-suite-preparation.md), actual predecessor driver and relevant implementation/helper sources were read. Project guidance and `docs/development.md` were read during implementation. This document is the incremental re-review handoff, not a replacement safety approval or a new architecture.

The old 682 candidate, its 493-pin manifest, assertion/helper sources, the passed 88 Native candidate and the old 4dc sealed workspace remain immutable. Only a new ignored candidate was prepared; no Root application/configuration/test/source code was edited. The only canonical document written by this remediation is this report. No Root `working/` file was written. The separate server observer preparation is independent; its mutable draft was neither inspected nor edited for this handoff.

Implementation and pure/mock/private-fixture checks were completed in the preceding preparation turn. This final handoff performed only read/hash/metadata/pin/lineage/syntax/ignoredness verification before writing this report; it did not change or regenerate candidate bytes, pins or fixtures. No drift was found in those checks.

## B1 and the exact bounded correction

The pinned installed built-in Vitest writers use default-mode `writeFile`/`writeFileSync`. With absent destinations and ambient umask 0022, default 0666 creation produces 0644. A private 0700 ancestor limits traversal but does not satisfy the explicit raw-file mode-0600 contract. Raw JSON can contain titles, full names and failure diagnostics and remains unsuitable for publication.

The replacement changes the executor and adds one compact artifact helper plus one additive test fixture. `make-pins.mjs` additionally retains the complete 682 manifest as a parent and verifies unchanged whole-file lineage. All other existing candidate source files are unchanged, or differ only by the operational UUID, as verified below.

### Authorized execution umask scope

`artifacts.mjs` exports `withPrivateArtifacts(run, processAPI=process)`:

1. Read the current process umask.
2. Set **`previous | 0o077`**, never clearing any stricter inherited bit.
3. Await the complete owned execution callback.
4. Restore the previous mask in an outer `finally`, including rejected execution or cleanup/evidence failure.

The actual driver enters this scope only after release validation, exact staged/pin binding, pinned Node/execArgv checks and the explicit eleven-key parent environment gate. It enters **before the consumed receipt or any other execution-created artifact**, before the Native runtime import/start and before any compile/sync/collection/run CLI dispatch. It remains in effect through runtime shutdown attempts, artifact descriptor closure, signal-listener removal, final source/configuration/metadata/pin observations, diagnostics and final run-record writing. Preflight failures inside the callback also restore the mask; no dispatch is authorized by entering the helper alone.

The restrictive mask is process state inherited by future OS children, not an environment variable and not an invented spawn option. In-process libraries also see it. Ordinary default 0666 files become 0600 under 0077; ordinary default 0777 directories become 0700. Existing stricter inherited bits remain set. A mask that removes required owner permissions is **not** relaxed to make creation succeed: the dedicated file mode check rejects it. No umask call occurs on module import or in pure policy/Source filtering. The import regression replaced `process.umask` with a call-counting wrapper and observed no calls while importing the actual driver.

This scope is a default-creation policy, not a claim that umask forces arbitrary library-requested owner bits, changes existing files, prevents a library explicitly changing its own mask/modes, or constitutes an OS sandbox. No broad cache-tree/runtime library permission certification is claimed without the future authorized run. No post-creation chmod repair or recursive permission traversal was added to the executor.

### Fixed exclusive destinations before Native

`createVitestArtifacts(D)` creates exactly:

- `D/collected-files.private.json`;
- `D/vitest-results.private.json`.

Both are created inside the executor's existing caught/cleanup region, **before `runtime.startBrowser` and before all three CLI kinds**. Each uses `O_CREAT | O_EXCL | O_RDWR | O_NOFOLLOW` with requested mode **0600**. There is no option for a browser-supplied output path. Existing files, directories, hardlinks or symlinks are not adopted, truncated, removed or chmod-repaired.

Immediately after creation, `fstat` and `lstat` must show a regular, non-symlink, current-real-UID file, exactly mode 0600 including absence of special permission bits, nlink 1, and matching device/inode. The original descriptors remain held until runtime cleanup, preventing reuse of an unlinked original inode while identity is being checked. A partial creation failure independently closes already retained descriptors and leaves the created file for private evidence; it does not delete or reuse it.

Vitest's pinned built-in overwrite operations can write into these existing regular files without changing their creation mode. Thus there is no create-0644-then-chmod window for either raw output. The process-wide restrictive mask is an additional protection for ordinary creations elsewhere in the owned execution and descendants. No chmod follows any of the 76 declared package links.

### After CLI, before parse/reconciliation

After collection CLI completion, the driver verifies **both** retained destinations before parsing collection JSON. After run CLI completion, it again verifies both before the observer/JSON reconciliation. `readJSON` also verifies both files, opens the selected path using `O_RDONLY | O_NOFOLLOW`, checks that descriptor against the retained original device/inode/owner/type/mode/nlink identity, reads through that checked descriptor, rechecks descriptor and pathname state, and only then calls `JSON.parse`.

Read acceptance requires the returned byte length to equal the descriptor's initial size; final size, mtime and ctime must remain unchanged during the read. Before-parse failures include missing paths, path or descriptor identity replacement, symlinks, wrong owner, nonregular file, hardlink/nlink change, mode 0644 or special-bit drift, changed device/inode, short reads and observed read-time mutation. Empty, truncated and malformed JSON rejects. A later read-open cannot silently switch to an unchecked replacement pathname. These checks are bounded filesystem consistency defenses, not an absolute defense against a hostile same-UID process able to mutate files and restore metadata between observations.

Fresh exclusive creation means stale existing output cannot be accepted as this attempt's evidence. Empty precreated files do not pass parsing, and valid-but-incomplete JSON still must pass the unchanged dynamic collection and observer/result reconciliation. No fallback substitutes empty arrays, zero counts or an earlier artifact. The observer itself remains additive and unchanged.

### Failure, retention and cleanup

Artifact verification/read/parse exceptions occur inside the existing primary catch/finally, leaving the run failed. Runtime cleanup is still attempted through the unchanged `stopAll` boundary even when a mode/identity check throws. Artifact descriptor closure is attempted separately after runtime closure; each retained descriptor is attempted even if another close fails. Closure failure is retained as cleanup uncertainty and vetoes success. The outer umask scope is not exited until these attempts and final evidence attempts finish or reject.

There is no deletion of runtime outputs, workspace, URL-bearing configuration, caches or logs, on failure or success. Fixture-only temporary directories used in the prior private-filesystem tests were cleaned up by those tests; this is not runtime cleanup or a SOURCE workspace.

## Preserved behavior and lineage

Actual `verifyPins()` and an additional read-only audit established **519 unique pins**, **31 full-file lineage pairs**, all three parent subsets and all **76** declared dependency records. The current 519 entries retain every old 493 path/hash pair, rather than replacing the old set. They also bind the predecessor manifest and the new candidate's 24 source files plus unchanged filename inventory.

The 31 lineage pairs comprise the inherited eleven pairs and twenty whole-source comparisons to 682, excluding only its changed driver and pin generator. Those twenty include the entire existing client and fork fixtures, Source helper, policy, observer, environment, journal, guard and verification/helpers. Comparison uses only new-to-old UUID normalization where needed, not assertion rewriting or line-level filtering. `client.guard-test.mjs` is in fact byte-identical to 682. The fork fixture and policy preserve the complete frozen launch-record implementation/assertions modulo operational UUID.

The inherited eleven pairs still prove:

- **Eight byte-identical passed-88 Native files:** `runtime.mjs` renamed locally to `native-runtime.mjs`, `early-child.mjs`, `isolated-e2e-lifecycle.ts`, `isolated-e2e-transport.ts`, `chromium-loader.mjs`, `public-entry.mjs`, `diagnostics.mjs`, `entry-gate.mjs`.
- Byte-identical 4dc package-link helper.
- Whole frozen worker policy and whole 71-case fixture reconstructed from 4dc by UUID normalization only.

Eight historical assertion sources remain hash-verified whole-file references: 4dc `policy.guard-test.mjs`, `server.guard-test.mjs`, `journal.guard-test.mjs`, `media-filter.guard-test.mjs`, `lineage.guard-test.mjs`; 88 `safe.guard-test.mjs`, `entry.guard-test.mjs`, `esm.guard-test.mjs`. Original helpers/assertion bodies were not weakened. The old driver and old generator remain pinned provenance as part of the parent set.

No test assertion/default, pool, include/exclude, timeout, retry, scheduling vector or project-selection change was made. Both future collection/run still select client only; actual expected runtime identity remains `client (chromium)`. Dynamic source-file/case inventories, raw TaskResult retry/repeat counts, numeric module/case identity, observer event ordering and per-file/aggregate JSON joins remain unchanged. Standalone JSON remains `JSON_AGGREGATES_ONLY`, never sufficient client PASS evidence.

The private Vite cache/connect-only inverse, explicit fake **127.0.0.1:1** URLs with fresh NONREAL credentials, both fake Hyperdrive overrides, no-admin/no-real-credential/no-SQL execution path, public Playwright/Core ESM binding, parent Native ownership/cleanup conjunction, browser spawn denial before original CLI spawn, frozen fork policy and guard-only CLI execArgv remain unchanged. No child Native fallback or alternate runtime path was added. Private environment generation does not read Root `.dev.vars` or saved credentials. The future private fake `.dev.vars` writer is inherited executor behavior; it was not invoked during preparation or handoff.

The filename-only fixture results of **143 server / 36 client** remain regression observations, not fresh SOURCE capture, execution counts or hard caps. All 21 historical PG paths remain inert server metadata and not selected for client execution.

## Exact identities

| Artifact in D | SHA-256 |
| --- | --- |
| **pins.json — 519 unique entries** | **f184f3240e7592888e2d864179d05cde6ca29d89fb628e30208780ad505602e6** |
| **driver.mjs** | **7d1449fd91f95f45d35264fb27a21cf3c2975780a971d35a946b008d65600f35** |
| artifacts.mjs | 7d8445fd6734a33a1c3370f5a2fbe45719cfc756a3a1aae19539fb35bfc6fc41 |
| artifact.guard-test.mjs | 607f0af73d29b361eebfe8749cfb191887781245e2a760cc7e731be07eab0a66 |
| make-pins.mjs | 80050a6e3be8c72e4d3d8aabe49b2b080393ae09f4aac174f5f42f47e42d8e06 |
| verify-preparation.mjs | 255811dd8dc1b90283fd374a3e3cff189f81e8175b98e80d8e2f87f7b178dc31 |
| source.mjs | 87de6136bf62db555bf113bfc4d625dd7eaa9c984e8ee0da7b1b551dd6bc9e58 |
| client-policy.mjs | 1e929e883a301a5ed6f40b4f6d971b35e680adac0b2ffe4d0495421bb273ed2f |
| client-reporter.mjs | c1c7f3382e1483af0fbd81da0bb0a2880179d267b6f1cce6fcba79b51dd7b15b |
| pins.mjs | 22adeb7f14aa0a16566098a048ae5db5815cd3d7e32b36cee93e8e9f0ee6f892 |
| client.guard-test.mjs | 1dae072f4a08676173d3249f57dd419efcfdd149181d2bea91b18083fe51957d |
| fork.guard-test.mjs | 0754d09f4194b1815cb105d5d6ef6163b4ef0c34b50cc5053fddc5affcf20441 |
| journal.mjs | fcf1b0f93a38ec3903826bf2f07e9b748e989e73c0b4914230f9835a155165a7 |

| Preserved parent manifest | Entries | SHA-256 |
| --- | ---: | --- |
| 682 client | 493 | 433b8b9d7873b8da8d1204c693b27fd7401cfb92cf73a7ee2bc49eae90f0f578 |
| 4dc server | 340 | 3c826c07065ace1fd9895609cffe0aec079176056dc02d3212e09fa3d15037b7 |
| 88 Native ESM | 302 | 7ae16a9cc0549ef3512d19ca8f2f8ca1277bde05cfe8daf241f00b8de601748a |

All are exact raw file hashes, not InputSHA values. Parent containment, unique paths, current hashes, canonical regular-file identities and lineage were verified without regenerating pins at final handoff. The historical Native binary is deliberately skipped by non-native `verifyPins()`; no executable bytes or old PID were probed here. Unchanged pinned binary SHA remains `a0bfe7b4da4787b66058477d696cd1d09065d25f06a548947722b9af77ee8282`; Core boundary SHA remains `9393fa79e1c67c74edc26b610d65a4f7ed73d345a762465cc88340a33a2454ac`.

Historical 4dc sealed-state identities were read/hash-checked, not recaptured or modified: raw `snapshot.json` SHA `20bf03b65ae6e29468d0cc34347c1a74d12d57e6e27e84254e8f36ce0cfe12da`, stage snapshot identity `96c64021dd224bd7a075dda5501054a537dbdbb66d355930944ee2c22b8c024b`, InputSHA `0940bfa93086da47d3b5a7f63f16ae0be729ee6f6944151150afc77528416989`, status `STAGED_NOT_EXECUTED`. These are not a new client snapshot or current Root stability certification.

## Checks actually completed

All executable checks used direct installed Node `/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node`, **v24.22.0**, under `env -i PATH=/usr/bin:/bin`. TS-importing fixtures and verification used `--experimental-transform-types`. No `node --test` subprocess runner was used.

| Check | Actual outcome and timing/scope |
| --- | --- |
| Original `client.guard-test.mjs` | **162 PASS, zero failed**, exit 0 in preceding preparation; final handoff read the retained `client-check.private.log` and verified exact unchanged whole-file lineage/pins |
| Original frozen `fork.guard-test.mjs` | **71 PASS, zero failed**, exit 0 in preceding preparation; final handoff read retained `fork-check.private.log` and verified whole-file UUID-only lineage/pins |
| New `artifact.guard-test.mjs` | **50 PASS, zero failed**, direct Node terminal result in preceding preparation; exact final fixture bytes are pinned; not rerun during read-only handoff because it creates its own filesystem fixtures |
| Pin generation | Preceding preparation produced **519** unique pins / **76** declared packages, exit 0; generation log inspected at handoff; generator **not rerun** |
| Actual `verify-preparation.mjs` / `verifyPins()` | **PASS at final handoff**: 519 unique pins, three parent subsets, 31 full-file lineage pairs, public ESM bindings, 76 dependency records, private identities/modes, no live artifacts and historical stage identities |
| Additional read-only pin/lineage audit | **PASS at final handoff**: all 493 old path/hash pairs, 20 whole-source UUID-normalized pairs, eight byte-identical Native helpers, eight historical assertion references, current source/filename pin coverage, unchanged filename-inventory bytes and exact hashes above |
| Direct syntax checks | **24/24 PASS at final handoff** for every candidate `.mjs`, `.cjs`, `.ts` using direct Node `--experimental-transform-types --check` |
| Private filesystem audit | **PASS at final handoff**: canonical non-symlink current-UID candidate directory exactly **0700**; **29** top-level files, all regular non-symlink canonical current-UID **0600**, nlink 1, including no special permission bits |
| Git ignoredness | `git check-ignore D` **PASS** at final handoff |
| Runtime/staging artifact absence | **PASS**: no workspace, stage/snapshot, release/receipt, run, lifecycle journal, observation or diagnostic runtime artifact; only prepared sources, filename inventory, pins and prior check captures present |

The new fifty cases cover:

- Real own-private-filesystem output creation and ordinary default-mode overwrite under controlled inherited masks **0022, 0000, 0077 and 0177**; both outputs are measured **0600 immediately after the exclusive open**, before any writer overwrite, and retain their inode/mode afterward.
- A stricter **0777** mask is preserved and required exact file-mode creation fails closed rather than loosening it.
- Prototype-inherited mock spawner sees the restrictive process mask, with correct receiver, no `UMASK` environment substitute and no spawn `umask` option. A prototype process API mock likewise preserves its method receiver and old mask.
- Awaited cleanup failure still restores the old mask only afterward; actual driver import has no umask-call side effect.
- Both paths reject preexisting regular files, symlinks, directories and hardlinks, without overwriting a target; both reject final missing/symlink/replaced-inode/changed-mode/special-mode/hardlink/empty/truncated/malformed cases.
- Injected descriptor UID/device/inode/nlink/mode faults, short reads whose returned prefix is nevertheless valid JSON, replacement between validation and read-open, read-time mode mutation, partial creation cleanup and independently attempted descriptor closures.
- Five scenarios extracting the **actual complete executor body** with every preflight/Source/native/filesystem/child boundary injected: collection-mode drift, result-inode drift, runtime cleanup failure, artifact-close failure and final-evidence failure. They confirm restrictive mask at mock dispatch and cleanup, precreation before mock Native, retained resources, best-effort runtime/descriptor/final-evidence attempts and restoration after rejection. Injected fake release/stage objects are only in-memory mock data, not a release file or authority; injected Source functions never call `sourceState(ROOT)`.
- Static assertions against the actual pinned installed writer strings and driver scope/order; no Vitest/config/provider evaluation occurs.

The prototype/dispatch tests are **mocks**, not empirical OS-child inheritance or actual Native/Vitest tests. The filesystem mode/overwrite cases do use real files owned by this candidate's fixtures. Owner-change attacks are injected `fstat` faults, not privileged real chown. The complete original 162/71 assertions were not replaced by these new cases.

Representative completed command forms (with `NODE` and `D` expanded as above) are recorded for reproducibility, not as permission grants:

```text
env -i PATH=/usr/bin:/bin NODE --experimental-transform-types D/client.guard-test.mjs
env -i PATH=/usr/bin:/bin NODE --experimental-transform-types D/fork.guard-test.mjs
env -i PATH=/usr/bin:/bin NODE --experimental-transform-types D/artifact.guard-test.mjs
env -i PATH=/usr/bin:/bin NODE D/make-pins.mjs                 [preceding preparation only]
env -i PATH=/usr/bin:/bin NODE --experimental-transform-types D/verify-preparation.mjs
env -i PATH=/usr/bin:/bin NODE --experimental-transform-types --check D/<each-source-file>
```

The additional final audit was an inline direct Node read/hash/assert script, not another candidate file or pin generator. It wrote nothing. No new fixture run or check capture was written during final handoff. Candidate file count and hashes above were measured before this canonical report, which is outside D and outside its helper pin set.

## Limits, separate gates and incremental re-review request

This handoff addresses the single B1 permission-policy delta. It does **not** establish actual provider/Native/Vitest compatibility, successful private compilation/sync, any client test result, broad generated-cache permission behavior, or current Root Source coherence. The direct Node `--experimental-transform-types` parent caller still differs from the prior passed-88 tsx caller. Pure imported TypeScript/mock success is not proof of the exact future Native caller/provider combination. **Native88 PASS is not client PASS.**

No actual candidate/test child fork/spawn, Vitest/config/SDK runtime import, Native/browser/page, provider/app contact, SQL/SQLite/Postgres operation, credential discovery/read, migration/fixture/DDL, Root `sourceState`/source-content manifest, Source copy/capture/stage, private compilation/sync/build, package manager/install/download, release generation/consumption or commit occurred. Shell-dispatched direct Node processes were only permitted preparation fixtures or final read-only verification/syntax checks. No new current SourceManifest or snapshot was made. Candidate-helper copying is not Source staging. No native binary or historical PID was probed. No unrelated Root stability claim is made.

The known raw-JSON default-mode issue is relevant to the separate server observer preparation too; this client correction does not repair, inspect or approve that in-progress candidate or the old sealed server workspace. Server zero-retry observer evidence, SQL authority and execution permission remain separate gates. Maintenance credential reuse remains **PENDING**; the client fake-DSN path supplies no real database authority.

Requested next step is **bounded independent re-review of this exact 0ed candidate/pin SHA**, specifically the authorized umask lifetime, before-Native exclusive files, retained/no-follow descriptor identity and before-parse verification, and failure cleanup preservation. The prior canonical review remains the context for unchanged boundaries; this report is not reviewer approval of its own implementation.

Only after independent approval and coordinated release of all retained-source/document writers may the parent consider a **fresh exact-candidate/pin SOURCE-only authorization**, with source true, client/server/full false and native false. That would require a new coherent Root-before/after/private snapshot and independent inventory/layout/permission inspection; the old 4dc workspace is not reusable here. Only after that separate inspection could a distinct exact new snapshot/InputSHA/pin authorization permit **ONE** client attempt: source false, client true, server/full false, native true, with external invocation accounting even on pre-receipt failure. No automatic retry, continuation or server/full promotion is granted.

**UNAPPROVED. Canonical report-writer ownership is released with this handoff. No follow-up writes, staging or execution are planned or authorized by this remediation.**
