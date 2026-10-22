# Independent bounded B3 media-filter safety review

## Decision: static approval of B3 correction; no execution or staging authorization

Reviewed actual candidate `/Users/beowulf/code/demdis/juno/.dev/server-unit-4dc7cf5c-ee94-4cd4-ac57-cb5f3fe80480/` against immutable immediate predecessor `.dev/server-unit-49d18a89-4945-4d97-87e3-ad9a4d5ab49f/`. **B3 is resolved within this static/pure/mock scope.** It is now appropriate to suggest **SOURCE STAGE ONLY**, subject to a separate fresh parent release and verified absence/release of all source and retained review-document writers. This report itself grants no source capture permission.

Read `docs/development.md`, canonical `isolated-server-journal-safety-review.md`, and the author's remediation report at its now-present canonical `docs/reviews/2026-10-17/working/isolated-server-media-filter-remediation.md`. Relocation is not pending. The canonical prior review independently accepts B1/B2 (71 + 73 + 106 inherited checks and 113 independent fault/shutdown scenarios); those results are inherited evidence, not rerun results of this bounded review.

## Actual delta and preserved boundaries

The complete driver reverses byte-for-byte to 49 after removing precisely the new early denial, removing the `allowed` export, and normalizing the operational UUID. Its new predicate rejects directory segments exactly named `media` or `evidence` anywhere beneath `docs/reviews/`; it is not a global image-extension filter. All existing exclusions remain conjoined with that denial. Similar filenames and ordinary review text remain eligible, subject to pre-existing exclusions.

Whole-file comparisons independently established:

- `runtime.mjs`, `ownership.mjs`, lifecycle/workspace/runtime-guard helpers, accepted fork-policy reference, complete 73-case server fixture and complete 106-case journal fixture are byte-identical to 49.
- Server policy (including release gate, dynamic selection, server scheduling, project boundaries, all-21-PG and zero-skip checks), operational fork policy, 71-case fixture and pin verifier differ only by operational UUID. No inherited assertion body was weakened or changed.
- The lineage test's only additional non-UUID change reverses the exact filter/export addition for its existing driver comparison. The pin generator's supporting changes pin/validate the immediate 321-pin predecessor and add the new filter test/filename fixture. It was read, not executed.
- `predecessor-hashes.json` is identical. No other functional delta, runtime/child-policy widening, hardcoded test-inventory cap, project-default change or broad source-filter disablement was found. The 143/36 constants are regression expectations, not a replacement for dynamic inventory selection.

The driver's actual source-read function still checks every component with `lstat`, rejects symlinks/nonregular paths, and opens with `O_NOFOLLOW`. Beyond exact inverse comparison, an independent injected-API check of that actual function rejected symlinks at all three positions of a synthetic path without opening anything; a regular synthetic path required exactly `O_RDONLY | O_NOFOLLOW`, read once and closed once. No real symlink/source tree was read or captured by this probe.

## Checks independently performed

All executable checks used existing direct Node **v24.22.0**, `/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node`, `--experimental-transform-types`, and `env -i PATH=/usr/bin:/bin`. No subprocess runner or actual child fork was used.

| Targeted check | Independent result |
| --- | --- |
| Submitted media-filter test | PASS: 49 evidence JPEGs denied, 14 mixed modified/untracked sources and all 21 PG filenames allowed; product assets/review text and old exclusions preserved |
| Submitted lineage test | PASS: 304-pin ancestor verified, 286 executable upstream entries verified, one native entry provenance-only/not probed, 34 predecessor-file hashes unchanged, private permissions and absent stage/run artifacts checked |
| Current pin verifier plus independent checks | PASS: 340 rehashed entries, 340 unique paths; all 321 immediate-predecessor path/hash pairs preserved; status remains UNAPPROVED |
| Independent concrete evidence enumeration | Actual evidence directory filenames exactly equal the fixture's 49 JPEGs; all denied; stat-only total 6,237,228 bytes excluded; no image content read |
| Independent predicate boundary cases | 29 PASS: direct and deeply nested media/evidence segments; nested combinations; similar filenames/directories; review Markdown/SRT; static images; source assets; schema, migration SQL and E2E source; generated/hidden/secret/log/path-traversal exclusions |
| Independent current filename-only inventory | Actual `src/` and `scripts/` directory-entry enumeration yields exactly the fixture's selected path set: 143 server / 36 client. Applying the new filter leaves that set unchanged. No source/test bodies read for inventory |
| Independent PG reconciliation | Fixture's 21 names exactly match 20 historical PG metadata names plus statement-moderation-history; all allowed |
| Actual source-read function, injected operations only | Three component-position symlink rejections; regular-path NOFOLLOW/read/close proof PASS |
| Direct syntax checks | Driver, filter test, lineage test and pin generator exit 0 |

No 71/73/106 suite reruns or repeat whole-infrastructure redesign review were needed: complete fixture/runtime inverses and the accepted canonical B1/B2 review preserve that boundary. Current fixture inventory is filenames, not tests executed; no current server/client/full/native pass is claimed.

## Exact reviewed identities

| File | SHA-256 |
| --- | --- |
| New `pins.json` (340 pins) | `3c826c07065ace1fd9895609cffe0aec079176056dc02d3212e09fa3d15037b7` |
| New `driver.mjs` | `f1293042955d948105ce66697ec6abf8d045c84a0f88b378b74d6d35eabef8b8` |
| New `runtime.mjs` (identical to 49) | `58d7ed59dac88d792bfe1d99b67cf7abadcd58b2137fcfd9419ede1d6b217c0b` |
| Immediate predecessor `pins.json` (321 pins) | `5d2f4583230a6dac8dccb575476736116120ca574d05c1876f84ffdd4fe52acc` |
| Earlier 304-pin manifest | `1ac3a93f7e859a4b68a89f60387ad8831938bd95a6221146088d0d3975546af6` |
| Accepted upstream 0d manifest | `454b7e789774920c65246d53d248978f7814532ade503d77536aae429b8cc626` |

## Remaining gates and limits

1. Parent must obtain final writer releases (including retained review text), confirm `noSourceWriters`, and separately issue a fresh exact-candidate/pin-bound source release with `authorizeSourceSnapshot=true`, `authorizeOneServerSuite=false`, `authorizeOneFullSuite=false`, `nativeBrowserAllowed=false`. Only then may SOURCE STAGE occur. This review neither issues nor consumes that release.
2. Inspect the future actual snapshot, dependency drift, dynamic inventory, untracked sources and all 21 PG paths. No `sourceState(ROOT)`, snapshot, source-copy or stage was performed here. Review Markdown is retained in capture; its exclusion from `inputDigest` does not waive coherent-capture writer quiescence.
3. Any later ONE server-only run needs its own fresh distinct nonce and exact staged snapshot/pin hashes, with source capture disabled and full/native still disabled. SQL/credential reuse is not approved here. User credential-reuse permission remains awaiting approval; source staging itself requires no PG credentials. No secret-file fallback is allowed.

No implementation or candidate/predecessor bytes were edited. Only this review document was authored. No credentials, `.dev.vars`, auth state, actual fork/spawn, SQL/DB access, Vitest, source snapshot/copy/stage, native/browser, SDK/app/provider, package manager, build/sync, commit or release occurred. Native historical provenance was not read/probed as a binary. Root product source/configuration/tests, DBs and native work were untouched by this review. This is bounded static approval to recommend the next separately authorized source stage, **not SQL, full-suite, native, E2E or server-run permission**.
