# Independent isolated-client artifact-mode safety re-review — bounded STATIC approval

## Decision, exact scope and ownership

**The prior B1 raw-JSON creation-mode blocker is resolved by the exact new candidate below within static, pure/mock and own-private-filesystem scope. No new actionable execution-safety blocker was found in this narrow delta. This is bounded STATIC approval to consider the next separately authorized SOURCE-only step, not authorization to stage or run anything. Actual client compatibility and client PASS remain unproven.**

Root: `/Users/beowulf/code/demdis/juno`.

Reviewed candidate, abbreviated **D**:

`/Users/beowulf/code/demdis/juno/.dev/client-unit-0ed14480-486d-4d8c-97bc-b671f6e0452e/`

Required exact identities, independently checked:

- **519-entry `pins.json`: `f184f3240e7592888e2d864179d05cde6ca29d89fb628e30208780ad505602e6`**.
- **`driver.mjs`: `7d1449fd91f95f45d35264fb27a21cf3c2975780a971d35a946b008d65600f35`**.

Read the full canonical [previous isolated-client safety review](./isolated-client-suite-safety-review.md), the full [artifact-mode remediation handoff](./isolated-client-artifact-mode-remediation.md), and `docs/development.md`. Reviewed the actual old/new driver diff, entire new artifact helper and fifty-case fixture, pin verifier/generator and preparation verifier, installed writer statements and relevant cleanup/diagnostics code. The predecessor review accepted the surrounding architecture within its stated limits and blocked **only B1**, not all infrastructure. This report carries those bounded conclusions forward only where actual whole-file lineage proves no semantic change. It does not replace the historical predecessor decision or claim a new full-stack review.

The only persistent file written by this reviewer is this canonical report, at `docs/reviews/2026-10-17/working/isolated-client-artifact-mode-safety-review.md`, not Root `working/`. No candidate/pin/helper/application/configuration/test code was changed. Reviewer-owned temporary private filesystem fixtures were removed after their checks; candidate/runtime evidence was not deleted. No code fix or pin regeneration was performed.

## B1 resolution: actual execution lifetime and creation policy

The actual driver delta is restricted to the new helper import, wrapping the existing executor callback, retaining the artifact manager, exclusive precreation, verified descriptor-backed JSON reads, and independent artifact closure. The existing CLI plans, collection/run argv, reconciliation, source/package transforms and runtime ownership path are not replaced.

### Execute-scoped restrictive umask

`withPrivateArtifacts()` reads the caller's mask and sets **`old | 0o077`**. It does not clear stricter inherited bits, invent an environment setting, or add a nonexistent spawn `umask` option. The complete asynchronous callback is awaited inside `try`, with restoration of the exact old mask in the outer `finally`.

The actual executor enters the scope after release/staged-pin/Node/explicit-parent-environment validation and **before the consumed receipt, runtime-helper import, library/Native startup or CLI dispatch**. The callback covers preflight work, all commands, caught artifact/parse faults, runtime shutdown, artifact closure, listener removal, final source/metadata/configuration/pin observations, diagnostic save and final run-record write. A rejecting final evidence write still exits through umask restoration. Importing the actual driver does not call umask or dispatch runtime work; both the submitted fixture and an independent fresh-process import check established this.

Ordinary default 0666 creation under 0022 becomes 0600 during the scope; ordinary default directories are owner-only. Existing stricter bits remain set. Independent testing of inherited **0277** observed the preserved 0277 mask and an exclusively created **0400** file; exact-mode validation rejected it and did not proceed to create the second destination. The submitted fifty cases additionally exercise 0777 failure. Failing before Native, rather than weakening owner-restricting masks, is the intended contract.

This is process-wide state, not a sandbox. Native/library code that deliberately resets its mask or chmods files is not made harmless by this helper. No broad generated-cache/runtime-library permission certification is inferred from these pure checks. Ordinary OS-child inheritance is a source/platform fact here; the spawner observations were mocks, not actual child experiments.

### Two exclusive destinations, 0600 from creation

`createVitestArtifacts(D)` uses fixed names only:

- `collected-files.private.json`;
- `vitest-results.private.json`.

Both use **`O_CREAT | O_EXCL | O_RDWR | O_NOFOLLOW`, requested mode 0600**, inside the existing executor catch/finally region. Both exist and pass validation **before `runtime.startBrowser()` and before Paraglide, sync, collection or run dispatch**. There is no create-0644/chmod repair interval. Existing files, symlinks, directories and hardlinks reject rather than being adopted, truncated, deleted or repaired. Partial creation errors attempt closure of already acquired descriptors while retaining the created files.

Immediate `fstat`/`lstat` validation requires current real UID, regular/non-symlink type, exact **0600 including absence of special bits**, nlink 1 and matching device/inode. Original descriptors remain retained through runtime cleanup, preventing reuse of an unlinked original inode during subsequent comparisons. No Root chmod, recursive package traversal or permission repair following the 76 dependency links was added.

### Built-in overwrite behavior is version-pinned

Read the actual installed Vitest **4.1.10** writer statements:

- `dist/chunks/index.UpGiHP7g.js:3621–3627`: `await promises.writeFile(reportFile, report, "utf-8")`.
- `dist/chunks/cli-api.BK8pd4xc.js:14612–14617`: `writeFileSync(jsonPath, JSON.stringify(formatFilesAsJSON(files), null, 2))`.

These are ordinary existing-file overwrites, not rename/recreate writers. Default-mode overwrite of the precreated regular inode retains its mode and identity. Both sync and asynchronous ordinary overwrite were exercised using reviewer-owned files, not Vitest execution. The writer sources themselves are pinned and were independently rehashed:

| Installed writer source basename | SHA-256 |
| --- | --- |
| `cli-api.BK8pd4xc.js` | `a2d629ec07fbaf58055bca9858076c6c13763042d97196272c45ccfdb727f498` |
| `index.UpGiHP7g.js` | `cdafaf8e508042dddba72f8c7bbae84e2836ddb6b06c7026520c35d91af4e798` |

No reporter/config/provider evaluation occurred. Future writer changes require new pins/review, not an assumption that all reporter implementations preserve inodes.

## Evidence acceptance and failure behavior

After collection and after run, the driver verifies **both** destinations before reconciliation. `readJSON()` also verifies both, opens the chosen path with **`O_RDONLY | O_NOFOLLOW`**, checks the new read descriptor against the retained identity, reads through that descriptor, checks it and both retained/path identities again, and only then parses.

Acceptance requires owner/type/mode/nlink/device/inode consistency, returned byte length equal to the initial descriptor size, and stable final size/mtime/ctime across the read. Empty, truncated and malformed output throws. Missing/replaced/symlink/aliased paths, changed owner/mode/special bits/inode/device, short reads and observed read-time mutation throw. A valid selected file is not accepted when the other retained output has drifted; an independent cross-output test confirmed this. Fresh exclusive precreation prevents adopting stale prior-run JSON. A CLI that fails to write leaves empty output, not reusable success evidence. Valid-but-incomplete JSON must still pass the unchanged dynamic inventory and observer/result join. No fallback converts failure to an empty passing set.

These are bounded consistency checks, not a guarantee against a hostile same-UID actor capable of undetectable mutation between observations or rewriting semantically plausible contents. No such stronger claim is needed to resolve the ordinary built-in-writer mode counterexample.

### Cleanup remains conjunctive and independent

Artifact creation/read/verify/parse faults enter the existing primary catch/finally. `stopAll()` is attempted before artifact closure; its independent logging, group/handle closure and stopped assertion remain unchanged. Artifact closure is a separate caught step, iterating all retained descriptors even if one close throws. Creation failure also attempts every descriptor acquired so far. Read-descriptor close failure propagates instead of returning JSON success. Unknown/failed physical closure vetoes success; a close exception is not proof of closure.

Independent injected checks covered a read-descriptor close exception, a pathname-check exception followed by two descriptor-close exceptions, and a second-file initial-fstat exception followed by both close exceptions. All expected closure attempts occurred and errors remained failures. The injected close functions physically closed fixture descriptors before throwing; that is a fault simulation, not a claim that an arbitrary real close error proves closure. In the actual driver, such uncertainty remains `FAIL` and does not suppress runtime shutdown or final evidence attempts.

The inherited Native shutdown requirement remains **retained early PID AND actual API identity AND exact owned group AND creation-time native HTTP closure AND every accepted/upgraded socket closure AND owned handles/startup certainty**. Process absence, empty observations or outer CLI exit cannot substitute. The new helper does not change any Native cleanup implementation. The actual runtime cleanup's non-short-circuiting behavior remains supported by predecessor review and byte-identical helper lineage, not a new Native execution.

There is no destructive runtime cleanup. Workspace/configuration, URL-bearing private artifacts, logs, caches and failure evidence remain retained. A failing diagnostic or final run write cannot grant PASS. The outer umask finally still restores after the final attempted evidence path.

## Preserved boundaries and independently checked lineage

Actual `verify-preparation.mjs`/`verifyPins()` passed, and a separate reviewer read/hash/metadata audit confirmed:

- **519 unique pins**, every old **493** path/hash pair preserved, all three parent subsets retained rather than replaced.
- **31 whole-file lineage pairs**: inherited eleven plus **20** existing candidate source files unchanged except operational UUID normalization. The only changed old sources outside that set are the driver and pin generator; the helper and its fixture are additive. Filename-inventory bytes are unchanged.
- **Eight byte-identical passed-88 Native files**: local `native-runtime.mjs`, `early-child.mjs`, `isolated-e2e-lifecycle.ts`, `isolated-e2e-transport.ts`, `chromium-loader.mjs`, `public-entry.mjs`, `diagnostics.mjs`, `entry-gate.mjs`.
- The package-link helper remains byte-identical. Complete frozen fork policy and 71-case fixture retain whole-file UUID-only lineage. Historical assertion-source references remain pinned and were checked by the actual verifier; assertions were not rewritten to accommodate this change.
- **76** declared dependency records, canonical private directory 0700 and **29** top-level canonical current-UID regular 0600 files, nlink 1, including no special mode bits. All **24** source files are covered by current hashes/pins.
- No workspace/stage/snapshot/release/receipt/run/lifecycle/observation/Native-diagnostic runtime artifacts exist in this candidate. Existing preparation check captures are not runtime evidence.

Thus the predecessor's static boundaries remain applicable without rerunning the entire earlier API/assertion review:

- Collection/run still use the same client-only project, pool/scheduling/defaults, timeouts/retries/includes and dynamic filename/case inventories. Runtime identity remains `client (chromium)`. Historical **143 server / 36 client** filenames and all **21 PG** metadata paths are not execution counts or hard limits.
- The observer still reads actual raw retry/repeat fields, checks public/raw agreement and numeric project/module/case IDs, and joins exact dynamic inventories, events and per-file/aggregate JSON counts. Standalone JSON remains **`JSON_AGGREGATES_ONLY`**, never client PASS evidence. Raw JSON is still private potentially sensitive evidence, not publishable sanitized output.
- Minimal private cache/connect-only Vite inverse, guarded endpoint handoff, Source media/evidence filtering and private package-only link layout are unchanged. No broad package/store-follow operation was added.
- Fake CLI URLs remain **127.0.0.1:1** with fresh NONREAL credentials and both fake Hyperdrive overrides. No Root `.dev.vars`, saved credentials, real admin input or SQL authority is introduced. No SQL is authorized in any mode by this report.
- CLI Chrome/Chromium/Playwright spawn fallback remains denied before the original spawn; there is no child-Native alternate path. Public Playwright/Core ESM bindings and inherited runtime ownership are unchanged.
- The direct **Node v24.22.0 `--experimental-transform-types`** parent remains different from the historical passed-88 tsx caller. Pure TS-import/mock success does not prove the actual Native/provider/caller combination. **Native88 PASS is not client PASS.**

## Exact reviewed identities

| Candidate artifact | SHA-256 |
| --- | --- |
| `pins.json` — 519 unique entries | `f184f3240e7592888e2d864179d05cde6ca29d89fb628e30208780ad505602e6` |
| `driver.mjs` | `7d1449fd91f95f45d35264fb27a21cf3c2975780a971d35a946b008d65600f35` |
| `artifacts.mjs` | `7d8445fd6734a33a1c3370f5a2fbe45719cfc756a3a1aae19539fb35bfc6fc41` |
| `artifact.guard-test.mjs` | `607f0af73d29b361eebfe8749cfb191887781245e2a760cc7e731be07eab0a66` |
| `make-pins.mjs` | `80050a6e3be8c72e4d3d8aabe49b2b080393ae09f4aac174f5f42f47e42d8e06` |
| `source.mjs` | `87de6136bf62db555bf113bfc4d625dd7eaa9c984e8ee0da7b1b551dd6bc9e58` |
| `client-policy.mjs` | `1e929e883a301a5ed6f40b4f6d971b35e680adac0b2ffe4d0495421bb273ed2f` |
| `client-reporter.mjs` | `c1c7f3382e1483af0fbd81da0bb0a2880179d267b6f1cce6fcba79b51dd7b15b` |
| `pins.mjs` | `22adeb7f14aa0a16566098a048ae5db5815cd3d7e32b36cee93e8e9f0ee6f892` |
| `client.guard-test.mjs` | `1dae072f4a08676173d3249f57dd419efcfdd149181d2bea91b18083fe51957d` |
| `fork.guard-test.mjs` | `0754d09f4194b1815cb105d5d6ef6163b4ef0c34b50cc5053fddc5affcf20441` |
| `journal.mjs` | `fcf1b0f93a38ec3903826bf2f07e9b748e989e73c0b4914230f9835a155165a7` |

| Preserved parent manifest | Entries | SHA-256 |
| --- | ---: | --- |
| 682 client | 493 | `433b8b9d7873b8da8d1204c693b27fd7401cfb92cf73a7ee2bc49eae90f0f578` |
| 4dc server | 340 | `3c826c07065ace1fd9895609cffe0aec079176056dc02d3212e09fa3d15037b7` |
| 88 Native ESM | 302 | `7ae16a9cc0549ef3512d19ca8f2f8ca1277bde05cfe8daf241f00b8de601748a` |

All identities are raw file SHA-256, not InputSHA. The historical binary remains provenance-only and was skipped by non-native verification; no executable bytes or historical PID were probed. Historical binary pin remains `a0bfe7b4da4787b66058477d696cd1d09065d25f06a548947722b9af77ee8282`, Core boundary pin `9393fa79e1c67c74edc26b610d65a4f7ed73d345a762465cc88340a33a2454ac`.

The unchanged 4dc historical snapshot was hash-checked, not recaptured: raw `snapshot.json` SHA `20bf03b65ae6e29468d0cc34347c1a74d12d57e6e27e84254e8f36ce0cfe12da`; stage snapshot identity `96c64021dd224bd7a075dda5501054a537dbdbb66d355930944ee2c22b8c024b`; InputSHA `0940bfa93086da47d3b5a7f63f16ae0be729ee6f6944151150afc77528416989`; status `STAGED_NOT_EXECUTED`. None is this candidate's new SOURCE evidence.

## Checks actually performed in this independent re-review

All executable checks used direct installed `/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node`, **v24.22.0**, under `env -i PATH=/usr/bin:/bin`. TS-importing fixture/verification/syntax calls used `--experimental-transform-types`. No `node --test` child-process runner was used.

| Independent check | Result |
| --- | --- |
| New actual `artifact.guard-test.mjs` | **50 PASS, zero failed**, direct Node exit 0 |
| Reviewer-authored adversarial checks | **8 PASS**, direct Node exit 0; own private files and injected APIs only |
| Actual preparation/pin verifier | **PASS**, 519 pins / 31 lineage pairs / 76 dependencies / 29 private files / no live artifacts |
| Separate read/hash/metadata/lineage audit | **PASS**; exact identities, all 493 old pairs, 20 UUID-only whole sources, eight exact Native files, writer pins, source pin coverage and special-bit-free private modes |
| Direct syntax checks | **24/24 PASS** for every candidate `.mjs`, `.cjs`, `.ts` |
| Actual old/new driver diff | Only the bounded artifact-mode changes described above |

The submitted fifty cases include creation under 0022/0000/0077/0177, stricter-mask failure, both-path preexistence/symlink/directory/hardlink rejection, malformed/empty/truncated/replaced/mode/inode attacks, injected owner/device faults, short reads/read races, partial creation and closure faults, import inertness, and five extracted-actual-executor cleanup/evidence failure scenarios. These use mocks at child/Native/Source boundaries, not actual runtime access.

The **eight independent** scenarios were: asynchronous built-in-style same-inode overwrite with 0600 creation under 0022; owner-restricting 0277 failure without relaxation; read-descriptor-close error preventing JSON return while retained descriptors still close; pathname-check failure followed by both close errors; second-file initial-fstat failure with both close errors; awaited primary/cleanup/evidence rejection ordering with exact method receiver/mask restoration; rejection of a good selected JSON file when the other output mode drifts; and fresh actual-driver import with zero umask calls. No candidate files were edited for fault injection.

The old 162-client and 71-fork fixtures were **not rerun here**: predecessor independent **162 + 71 + 22 extra** PASS and current whole-file/UUID-only lineage supply the unchanged-context evidence. The author's new-candidate 162/71 PASS is author evidence, not a fresh reviewer execution claim. No unexpected semantic diff justified reopening the entire previous 493-pin/API review.

## Remaining gates and actionable next step

1. **No new static delta blocker remains.** Parent may consider a **fresh exact-candidate/pin SOURCE-only authorization**, but only after explicit parent release and completion/release of **all relevant source and retained-document writers**. Source-code writers are reported absent as coordination context, not an independently monitored guarantee. The separate server observer/edaDoc report writer is pending; if still active, **wait for that writer's release before SOURCE staging**. This review neither writes nor approves that server candidate/report.
2. SOURCE-only authority must be separate: **source true; client/server/full execution false; native false**. This report supplies no release file or permission. Capture new coherent Root-before/after/private evidence and inspect the actual new SourceManifest/InputSHA, dynamic regular/untracked inventory, historical/PG metadata paths, media exclusions, package-only layout and private modes. Never reuse or mutate the old sealed 4dc workspace.
3. Only after independent inspection of that fresh stage may a distinct exact snapshot/InputSHA/pin release authorize **ONE client attempt**: **source false; client true; server/full false; native true**. Require external invocation accounting even for pre-receipt failure. No automatic retries, continuation or server/full promotion.
4. Actual Native startup/provider connection, direct-transform caller compatibility, private compile/sync and client test compatibility remain **UNPROVEN**. A future PASS requires the complete joined observer/JSON evidence and full physical-closure conjunction. Filename counts, standalone JSON, preparation fixtures and historical Native88 PASS are not substitutes.
5. SQL/credential authority is entirely separate and still **PENDING** with the user. No real credential reuse, maintenance permission or SQL operation is granted in any mode. Server observer correction/evidence and server execution require their own review and release.

No actual candidate/test child spawn/fork, Vitest/config/SDK runtime import, Native/browser/page, API/provider/app contact, SQL/SQLite/Postgres operation, credential discovery/read, Root `.dev.vars` or admin input, migration/fixture/DDL, `sourceState(ROOT)`, current Root source-content manifest/capture/copy/stage, private compile/sync/build, package manager/install/download, release generation/consumption, commit or code fix occurred. Shell-dispatched direct Node processes were limited to the permitted pure/mock/static/own-private-fixture/read-hash/syntax work. No broad Root coherence or runtime-cache certification is claimed.

**Canonical review-document writer ownership is released with this handoff. No further writes, staging or execution are planned or authorized by this reviewer.**
