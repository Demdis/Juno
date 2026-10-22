# Isolated server source staging — completed, not executed

## Outcome and authority

**Exactly ONE `--stage` invocation completed with actual exit 0. Status: `STAGED_NOT_EXECUTED`.** Capture completed at `2026-10-18T17:20:01.099Z`. No server suite, collection, SQL or native/browser execution occurred. This report was written only after capture and post-capture verification completed.

Root: `/Users/beowulf/code/demdis/juno`.
Exact candidate/private artifact directory (abbreviated `D` below):
`/Users/beowulf/code/demdis/juno/.dev/server-unit-4dc7cf5c-ee94-4cd4-ac57-cb5f3fe80480/`.
Private snapshot: `D/workspace/`.

Parent explicitly authorized source capture only after releasing all app/test/canonical-document writers. Independent canonical `isolated-server-media-filter-safety-review.md` approves B3 within its static/pure/mock scope; canonical `isolated-server-journal-safety-review.md` accepts B1/B2 while its earlier B3 staging block is superseded by the media-filter correction/review. These reviews do not authorize execution. Parent subsequently confirmed its concurrent 186 Native ESM audit was read-only to canonical/source/candidate files, permitted only ignored private fixtures/read-hash/import-only SDK work, and could not write canonical reports until this report and writer release. This staging worker loaded no SDK and did not review the unapproved Native ESM candidate.

## Exact identities

| Identity | Value |
| --- | --- |
| Candidate ID | `4dc7cf5c-ee94-4cd4-ac57-cb5f3fe80480` |
| Candidate pins SHA-256, before and after | `3c826c07065ace1fd9895609cffe0aec079176056dc02d3212e09fa3d15037b7` |
| Driver SHA-256 | `f1293042955d948105ce66697ec6abf8d045c84a0f88b378b74d6d35eabef8b8` |
| SourceManifestSHA / stage `snapshotSHA256` | `96c64021dd224bd7a075dda5501054a537dbdbb66d355930944ee2c22b8c024b` |
| Original execution-input SHA-256 | `0940bfa93086da47d3b5a7f63f16ae0be729ee6f6944151150afc77528416989` |
| Raw `snapshot.json` file SHA-256 | `20bf03b65ae6e29468d0cc34347c1a74d12d57e6e27e84254e8f36ce0cfe12da` |
| Git HEAD context, not clean-tree claim | `15daacbb5e973af9bec81a4814aba90e7c93c474` |
| Pinned helper SHA-256 | `c719ee312753d5550be7b586cbf4c1fc7ded587ea79060f46d770b14e1a919c7` |

SourceManifestSHA is SHA-256 of sorted `path + NUL + contentSHA256 + newline` entries, not the raw JSON file hash. InputSHA uses the same manifest serialization excluding `docs/reviews/`; review text remains part of the coherent full capture. This new report is deliberately not in the already-completed snapshot or candidate pins. No historical working-tree integrity claim is made.

## Preflight and single capture

Preflight independently verified exact root/candidate realpaths, actual driver hash, all 340 unique pinned file hashes, and candidate 0700 / existing regular files 0600. Verified the immediate 321-pin predecessor manifest (`5d2f4583230a6dac8dccb575476736116120ca574d05c1876f84ffdd4fe52acc`), preservation of every predecessor path/hash pair in current pins, and every `predecessor-hashes.json` entry. No infrastructure regeneration or repair was performed. The complete current pin manifest also pins inherited infrastructure; no native binary probe was performed.

Before release creation, workspace/stage/snapshot/metadata-before/source-before/source-after/dependency-layout/release-consumed/lifecycle/run artifacts and this canonical report were absent. All existing candidate entries were regular, non-symlink private files. Root metadata selection was inspected before staging. `JUNO_UNIT_LOCAL_ADMIN_URL` key was absent in the calling environment; only presence was tested, not any URL value. No secret-file fallback was used.

Created fresh exclusive `D/source-release.json` using `flag: wx`, mode 0600, a new UUID nonce and current `issuedAt` immediately before invocation (within five minutes). Exact release fields: candidate `id`, `issuedAt`, `nonce`, `parentRelease: true`, `sourceFinalReleased: true`, `noSourceWriters: true`, `independentReviewApproved: true`, `reviewedPinsSHA256` as above, `authorizeSourceSnapshot: true`, `authorizeOneServerSuite: false`, `authorizeOneFullSuite: false`, `nativeBrowserAllowed: false`. The actual driver's scoped `allowed()` and pure `server-policy.releaseGate` were read before use.

The single invocation used an empty environment except `PATH=/usr/bin:/bin`:

```text
/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node --experimental-transform-types /Users/beowulf/code/demdis/juno/.dev/server-unit-4dc7cf5c-ee94-4cd4-ac57-cb5f3fe80480/driver.mjs --stage --release-file /Users/beowulf/code/demdis/juno/.dev/server-unit-4dc7cf5c-ee94-4cd4-ac57-cb5f3fe80480/source-release.json
```

Actual Node version/path matched the driver pins. No retry, missing-file fallback, stage regeneration, follow-up stage or execution release was issued. Read-only Git CLI calls and the registered pure dependency-linker import were the expected stage operations; no application imports, contact ports or test-runner imports occurred.

## Captured sources and dynamic inventory

- **1,234** regular source files captured from current Git tracked/nonignored-untracked selection, including current modified files. Root-before, root-after-capture and private copied manifests were byte-for-byte identical as manifest objects; a further independent root/private rehash after staging also matched.
- **304** nonignored untracked paths inventoried; **253** captured. The **51** excluded paths are 49 evidence JPEGs, `docs/reviews/2026-10-17/media/.gitignore`, and `.claude/settings.local.json`. Only filenames/stat information was inspected for excluded files, not their contents.
- Review media/evidence exclusion therefore covers **50 paths / 6,237,304 bytes**, consisting of **49 JPEGs / 6,237,228 bytes** plus the 76-byte media ignore file. No review image bytes were read/copied. Product assets remain allowed; the reviewed predicate does not globally reject image extensions.
- Hidden/secret/recording/database/log/generated Paraglide and other reviewed exclusion predicates remained active. No `.dev.vars`, auth state, credentials or ignored private fixtures were read/copied by this worker. Review text was retained. Migration SQL and fixture source files can be inert captured source; neither was executed or used to access any database.
- Filename-based dynamic selection yields **179 current selected files: 143 server / 36 client**, including **56 untracked selected files**. Independent recursive filename-only enumeration of actual `src/` and `scripts/` reconciled exactly to every selected path, without an inventory cap. This is not Vitest collection.
- Historical comparison: 176 old selected paths; no removed paths and no old selected untracked path missing. Added: `src/lib/server/repositories/statement-moderation-history.spec.ts`, `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/[statementId]/moderation-reason.ssr.spec.ts`, and `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/moderation-list-reason.ssr.spec.ts`.
- **All 21 PG filenames** are present, unique and assigned to server: exactly the 20 historical metadata names plus the new statement-moderation-history path. The complete list is retained at `D/postgres-files.json`. Historical analysis/expected inventories were read only as metadata, not treated as current execution results.

Actual test collection and actual tests remain **DEFERRED**. Server scheduling, PG enablement flags and collection/result reconciliation code are future-only: no such commands or flags were executed by this release.

## Dependencies, permissions, metadata and pins

Independently verified all **76** declared package links against captured `package.json` and retained target/manifest hashes. Private `workspace/node_modules` and scope containers are real 0700 directories; only declared package entries are symlinks into the actual root installed `node_modules` package targets. Exact entry-set equality was checked, including every scope. There is no private `.pnpm`, `.bin`, hidden metadata, unknown entry or whole-node_modules link. Root package targets may legitimately resolve within root `node_modules/.pnpm`; no entire store was linked/copied.

Direct CLI entrypoints/manifests were resolved and hashed only: Vitest 4.1.10, Paraglide 2.23.2, SvelteKit 2.70.2 and Drizzle Kit 0.31.10. The local-only message-format plugin path/hash was retained. No CLI or plugin was imported/executed. Dependency root graph/manifests were inspected, not a transitive runtime execution proof. Raw target paths and hashes remain private in `D/installed-clis.json`, `D/local-plugin.json` and `D/dependency-links.json`.

Recursive post-stage permission checks covered **258 real directories / 1,276 regular files** then present in the candidate tree, all 0700/0600; symlinks were restricted to verified package entries and not traversed. The subsequently exclusive-created private verification report requested 0600. Workspace and artifacts are retained without cleanup.

**Zero new root metadata drift in the selected seven-entry set:** `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `node_modules/.modules.yaml`, `node_modules/.package-map.json`, `node_modules/.pnpm-workspace-state-v1.json`, `node_modules/.pnpm/lock.yaml`. Before/after/current selected path/hash/mtime/size objects match exactly. This is selection-scoped stability only, not all root metadata, installed-store or historical integrity certification. All **340 pins** reverified stable after capture; pin manifest remains unchanged, not regenerated or relabeled by this worker.

No execution artifacts (`release-consumed.json`, `run.json`, `lifecycle.ndjson`, `metadata-before-execution.json`, `vitest-results.json`, `collected-files.json`) existed at final verification. Stage record has empty `commandsExecuted`, `groups` and `handles`; native/browser is `NOT_STARTED`. Its numeric `client: 36` is an inventory count, not a client execution result.

## Retained private evidence

All paths below are relative to the exact absolute private directory `D` given above; source contents are not dumped into this report:

- `source-release.json`, `stage.json`, `source-stage-verification.json`.
- `source-before.json`, `source-after-capture.json`, `snapshot.json`, `workspace/`.
- `untracked-inventory.json`, `expected-files.json`, `inventory-summary.json`, `postgres-files.json`.
- `metadata-before-staging.json`, `metadata-after-staging.json`.
- `dependency-layout.ts`, `dependency-links.json`, `installed-clis.json`, `local-plugin.json`.
- Original immutable candidate infrastructure, predecessor hash records and `pins.json` remain retained.

## Remaining gates and writer handoff

1. Parent independently reviews this actual snapshot, inventories, package layout and retained metadata **before any server run or canonical Native ESM review-document writer resumes**.
2. Any future ONE server-only execution requires its own fresh distinct nonce, exact staged snapshot/pin hashes, `authorizeSourceSnapshot: false`, `authorizeOneServerSuite: true`, and full/native permissions still false. This SOURCE release cannot authorize SQL or be reused for execution.
3. Maintenance credential reuse permission remains **PENDING**. `JUNO_UNIT_LOCAL_ADMIN_URL` was absent. No guessed credentials, admin URL read, `.dev.vars` access, maintenance connection, SQL, DDL, migration application or fixture execution occurred.
4. No Vitest CLI/import, fork, sync, Paraglide compilation, build, Wrangler, browser SDK/native/provider/package-manager action, commit, root working/core-ledger edit, or execution release occurred. Client/full/native proof remains pending; Root 7C archived exception and Themis EN/browser closure are parent-provided context, not rerun claims.

**SOURCE writer ownership is released with completion of this report. No follow-up writes are planned or authorized by this worker.** The only canonical write is this post-capture report; the existing source snapshot intentionally predates it. Parent's independent review is still required; this report grants no additional execution authority.
