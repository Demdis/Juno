# Isolated observer SOURCE staging — STAGED_NOT_EXECUTED

## Scope and decision

Root: `/Users/beowulf/code/demdis/juno`.

Under the parent's explicit SOURCE-only release, invoked the two reviewed candidates **exactly once each, sequentially CLIENT then SERVER**. Both direct Node commands exited **0** and both actual `stage.json` records say **`STAGED_NOT_EXECUTED`**. No execution release was created. A SOURCE release is **not execution authority**.

Actual artifact timestamps are **2026-10-18 UTC**; this document intentionally uses the parent-requested `2026-10-17/working/` review location. The parent's accepted bounded STATIC reviews, including the returned independent server review, are the authorization context, not a claim that preparation fixtures prove runtime compatibility. The deferred independent server review was not persisted or rewritten here.

**Both new full source manifests are identical. Both new Input SHAs equal old4dc's Input SHA. No non-review path changed from old4dc.** Before/after/private equality was independently verified before this canonical document was created. This document is a deliberately subsequent review-only Root addition; it is not part of either sealed capture and neither capture was repeated to include it.

One ancillary audit assertion failed after both successful captures: it incorrectly demanded that every direct installed CLI entry be individually present in `pins.files`. Read-only inspection established that these entry files and the local plugin entry are not individually in either reviewed pin list. Their owning package manifests are pinned; their actual entry bytes match the new staging records and the retained old4dc CLI/plugin records exactly. This distinction is retained below, not repaired or concealed. No candidate, pins, release, staged workspace or capture was modified, and no staging retry occurred.

## Exact candidates and release identities

Client D:

`/Users/beowulf/code/demdis/juno/.dev/client-unit-0ed14480-486d-4d8c-97bc-b671f6e0452e`

Server D:

`/Users/beowulf/code/demdis/juno/.dev/server-observer-f81d9706-8528-4b2f-b20b-b923f1f807e2`

| Identity | CLIENT | SERVER |
| --- | --- | --- |
| Candidate ID | `0ed14480-486d-4d8c-97bc-b671f6e0452e` | `f81d9706-8528-4b2f-b20b-b923f1f807e2` |
| Reviewed pins entries | 519 | 531 |
| `pins.json` SHA-256 | `f184f3240e7592888e2d864179d05cde6ca29d89fb628e30208780ad505602e6` | `7f8d8aac5178e602683e779618710aa1c6c57354d5090ce64320df31979da81f` |
| `driver.mjs` SHA-256 | `7d1449fd91f95f45d35264fb27a21cf3c2975780a971d35a946b008d65600f35` | `c076bdf1f195a6088a63f9171ae0e11d35bcea224b3f2d6d8e56cdbc264245ca` |
| Fresh SOURCE nonce | `00d3edc9-34d0-4807-80c3-618c3491084e` | `9f61a30b-e405-4015-a498-3b5d5d1e0a9f` |
| Stage creation UTC | `2026-10-18T18:27:06.209Z` | `2026-10-18T18:27:07.985Z` |
| Actual invocation count / exit | **1 / 0** | **1 / 0** |
| Status | **STAGED_NOT_EXECUTED** | **STAGED_NOT_EXECUTED** |

Each candidate has its own fresh exclusive regular **0600** `source-release.json` with matching ID, new UUIDv4 nonce and current issuedAt. Actual separate release gates were read first. Both releases set `parentRelease`, `sourceFinalReleased`, `noSourceWriters`, `independentReviewApproved`, and `authorizeSourceSnapshot` true; `authorizeOneServerSuite`, `authorizeOneFullSuite`, and `nativeBrowserAllowed` false; and the exact reviewed pin hash. The client release additionally sets its required `authorizeOneClientSuite:false`. No unknown server client-authorization key was added. No other release was created.

Preflight rejected existing workspace/stage/snapshot/source receipts/releases/dependency-layout/runtime artifacts rather than adopting or repairing them. Both candidates were checked before dispatch; exact pins/driver and non-native pinned bytes were checked again immediately before each invocation. The drivers' actual pin verifiers also ran inside staging. Final independent pin verification found all non-native entries unchanged. Native binary provenance was skipped without reading the binary.

## Actual commands and private accounting

The executable was exactly `/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node`, **v24.22.0**, with only `--experimental-transform-types` as the Node flag. Each command was dispatched with the complete positive environment **`{PATH:'/usr/bin:/bin'}`**, no inherited credentials or other environment keys, and Root as cwd. Equivalent full command transcriptions:

```text
env -i PATH=/usr/bin:/bin /Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node --experimental-transform-types /Users/beowulf/code/demdis/juno/.dev/client-unit-0ed14480-486d-4d8c-97bc-b671f6e0452e/driver.mjs --stage --release-file /Users/beowulf/code/demdis/juno/.dev/client-unit-0ed14480-486d-4d8c-97bc-b671f6e0452e/source-release.json

env -i PATH=/usr/bin:/bin /Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node --experimental-transform-types /Users/beowulf/code/demdis/juno/.dev/server-observer-f81d9706-8528-4b2f-b20b-b923f1f807e2/driver.mjs --stage --release-file /Users/beowulf/code/demdis/juno/.dev/server-observer-f81d9706-8528-4b2f-b20b-b923f1f807e2/source-release.json
```

The actual commands used direct subprocess argv and explicit environment, not shell/package-manager dispatch. The actual server entry was checked and selects `stage(...)` for `--stage`. Neither execute branch was invoked. Each candidate's complete stdout/stderr was redirected from creation into exclusive **0600** `source-stage.private.log`, not dumped. The driver output includes its private stage JSON; terminal reporting was limited to inventory/hash verification summaries.

External one-shot accounting lives in the new private **0700** directory:

`/Users/beowulf/code/demdis/juno/.dev/source-only-staging-20261017-once/`

- `client-invocation-spent.json`, `server-invocation-spent.json`: written **before** the respective dispatch, count 1, exact argv/environment/nonce; failure would still spend the attempt.
- `client-command-status.json`, `server-command-status.json`: actual exit code 0.
- `root-before.json`, `root-after.json`, `metadata-before.json`, `metadata-after.json`: independent read/hash observations.
- `old-identities-before.json`: bounded old sealed record identities.
- `verification-summary.json`: final read-only verification, including the ancillary assertion failure and direct-entry pin-membership distinction.

Private orchestration source is retained at `.dev/source-only-capture-once-20261017.py`; it must **not** be rerun. Its exclusive accounting-directory creation also prevents accidental reuse. The later `.dev/source-only-postcapture-audit-20261017.py` contains no staging or runtime dispatch and only independently audits the already completed artifacts. Both are 0600. The initial orchestration process exited 1 solely at its post-both direct-entry pin-membership assertion, **not** at either stage invocation. The second process did not retry/repair staging; it reported the actual coverage distinction and completed the remaining read-only observations.

## New source identities — both candidates independently verified

| Measure | CLIENT | SERVER |
| --- | --- | --- |
| SourceManifest SHA (`stage.snapshotSHA256`, path-NUL-hash-LF digest) | `7f1551684d36728be544daa619ed63c4baedf5fb01566bc5e11a3bad542263ab` | `7f1551684d36728be544daa619ed63c4baedf5fb01566bc5e11a3bad542263ab` |
| Input SHA (same digest excluding `docs/reviews/`) | `0940bfa93086da47d3b5a7f63f16ae0be729ee6f6944151150afc77528416989` | `0940bfa93086da47d3b5a7f63f16ae0be729ee6f6944151150afc77528416989` |
| Raw `snapshot.json` file SHA-256 | `d3413982e2a7a7076fed77c2c6884651aa88cc09fb1bff60b544b5198604e28d` | `d3413982e2a7a7076fed77c2c6884651aa88cc09fb1bff60b544b5198604e28d` |
| Captured regular source files | 1,242 | 1,242 |
| Captured nonignored untracked source files | 261 | 261 |
| Filename-selected test inventory | 179 | 179 |
| Server / client filename classification | 143 / 36 | 143 / 36 |
| Nonignored untracked selected filenames | 56 | 56 |
| PG metadata filenames | 21 | 21 |
| Root package/selected metadata records | 7 | 7 |

Root HEAD recorded by both stages: `15daacbb5e973af9bec81a4814aba90e7c93c474`.

Independent verification required the complete Root tracked/nonignored-untracked allowed regular-file manifest to equal each candidate's `source-before.json`, `source-after-capture.json` and `snapshot.json`, and rehashed every private copied source file. Both manifests equal each other exactly, including review documents. Root source and selected metadata were rechecked before each dispatch and after both captures/audits, before canonical-document writing. No Root application/test/schema/configuration source writes occurred.

All historical 176 selected filenames remain. The dynamic current selection adds exactly:

1. `src/lib/server/repositories/statement-moderation-history.spec.ts`
2. `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/[statementId]/moderation-reason.ssr.spec.ts`
3. `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/moderation-list-reason.ssr.spec.ts`

No historical selected or historical untracked-selected path is missing. An independent filename classifier reproduced each `expected-files.json` exactly, including project and current untracked flags. All historical 20 PG metadata filenames plus statement-moderation-history are present in the server selection, unique and total 21. These are filename inventories and metadata, **not executed tests, counts of passing cases, or caps on future collection**. Actual collection and actual tests are **DEFERRED**.

The seven currently selected package/metadata records remained identical in the drivers' own before/after observations and the independent path/hash/size/mtime observations. This is **current narrow selected-metadata stability**, not whole historic node_modules/store integrity certification.

## Private layout and dependency evidence

For **each** new workspace:

- 1,242 regular single-link source files, all current UID and **0600**; every source hash equals its captured Root hash.
- Workspace root and all **256 real subdirectories** are current-UID **0700**. This count includes source directories and private dependency containers.
- Exactly **76 symlinks**, all declared package-only links under the real private `node_modules` and real scope containers. No other workspace symlink exists.
- Exact package declaration/name/target/manifest reconciliation against installed Root package targets and both reviewed pin manifests passed. All 76 owning manifests are pinned; no unknown links/entries are present.
- No hidden store, `.bin`, package-manager metadata/cache entry, whole `.pnpm` link, or whole Root `node_modules` link was adopted. Only the declared package links target installed packages; verification did not recurse through those links.
- New source releases, capture logs, stage/manifests, dependency-link/CLI/plugin records checked as **0600**. No chmod-after-capture repair occurred.

The copied `dependency-layout.ts` / workspace helper hash is `c719ee312753d5550be7b586cbf4c1fc7ded587ea79060f46d770b14e1a919c7` in both stages.

Direct CLI records resolve to the actual installed package entries. Their paths/versions/hashes equal old4dc's retained installed CLI records exactly; the client has the first three, the server all four:

| Entry | Actual SHA-256 |
| --- | --- |
| Vitest 4.1.10 `vitest.mjs` | `39db22f579acf5639bbb17a261408debbde03f4692c0c439e77e7f13aeba74d6` |
| Paraglide 2.23.2 `bin/run.js` | `2239f1d676e39c535982e82ac7c56d735e8b8d5b229dd060f547f848441d2975` |
| SvelteKit 2.70.2 `svelte-kit.js` | `9d2634a3aee36b0fa55994afe3bb143443f78fd4572d4e673962f1f9551689df` |
| Drizzle Kit 0.31.10 `bin.cjs` — metadata only | `44f5420e63c88e13e750f5233878b054e262c3223bd94eabf6ac05b2ae77abd7` |
| Local message-format plugin `dist/index.js` | `7776febfd7000276e434ca32ccf4ca826c00dc94bee1f295c0bb716d6e9e7451` |

**Coverage qualification:** these direct CLI and plugin entry files are not individually listed in either reviewed `pins.files`. Their package manifests are pinned, their new stage hashes equal current installed bytes, and retained old4dc records match. Do not describe this as direct-entry reviewed-pin coverage or silently strengthen the claim. A parent considering execution must resolve whether that existing coverage is sufficient; this report grants no execution authority and makes no pin changes.

Only source/configuration bytes were copied. No private Wrangler transformation, fake/real DB URL derivation, `.dev.vars` creation, generation or config evaluation occurred. Product source copies of configuration remain byte-identical to Root.

## Filtering and old sealed artifacts

Filename-only filtering independently confirmed **49 review JPEGs plus one hidden media `.gitignore`** are excluded (50 media/evidence filenames total). No excluded media/hidden-file content was read. All **18 selected product `static/` asset files** remain in each source manifest; media filtering did not indiscriminately strip product assets. Secret/hidden/generated-Paraglide paths were excluded by the actual source predicate, not opened to discover their contents.

Old4dc Input SHA is exactly the new Input SHA above. Independent old4dc-manifest comparison found **no changed non-review paths**, without forcing/adopting its manifest or workspace.

The old candidates were not reused, copied, deleted, repaired or written:

- `.dev/server-unit-4dc7cf5c-ee94-4cd4-ac57-cb5f3fe80480`
- `.dev/client-unit-682dbb13-3618-45b8-9d2d-d248b72659bf`
- `.dev/full-unit-native-esm-88c770fd-8dd3-4d67-b629-37ea74e8e5bf`

Bounded before/after hashes of existing selected top-level sealed records (stage/source/snapshot/pins/run where present) remained unchanged. In particular old4dc raw `snapshot.json` remains `20bf03b65ae6e29468d0cc34347c1a74d12d57e6e27e84254e8f36ce0cfe12da`, distinct from the new raw snapshots. The old682/88 pin identities remain unchanged. No whole-old-workspace recursive integrity claim is inferred from that bounded record audit. Both new IDs/directories are distinct from these predecessors; matching current Input SHA does not make the new private workspaces old-workspace reuse.

## Explicit non-execution boundary and handoff

Neither driver recorded execution commands, groups or handles: all are empty arrays. Native/browser is `NOT_STARTED`. No `--execute-client`, `--execute-server`, `node --test`, package manager, test module/config/provider evaluation, actual collection, Vitest run, SvelteKit sync, Paraglide/build/preparation/pin generation CLI, SQL/client/connection/admin input, migrations, provider/API/auth/SDK runtime, native/browser/probe/current-PID operation occurred. No Root secrets, `.dev.vars`, saved cookies or inherited credential environment were read. Only Git filename/HEAD/ignoredness subprocesses needed by source staging and direct read/hash filesystem observations were used. No install, commit, removal or cleanup was performed.

**Maintenance permission remains PENDING. Client/server/full/native execution permission remains false.** Native88 historical PASS, STATIC reviews and these coherent source copies are not client/server PASS evidence.

All new SOURCE releases, external invocation receipts, private output, snapshots, link records and verification artifacts are retained. The parent must inspect each actual `stage.json` and manifest, including the pin-coverage qualification, before separately deciding any future permission. No subsequent execution, capture, repairs, follow-up task or scheduled work is authorized or planned here.

**SOURCE capture ownership and this canonical document writer ownership are released at handoff.**
