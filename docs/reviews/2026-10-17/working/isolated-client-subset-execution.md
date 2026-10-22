# Isolated client subset execution — FAIL; one permission spent

## Decision and scope

Root: `/Users/beowulf/code/demdis/juno`.

Candidate **D**: `/Users/beowulf/code/demdis/juno/.dev/client-unit-0ed14480-486d-4d8c-97bc-b671f6e0452e/`.

Under the parent's fresh, explicit client-only release, dispatched the actual `driver.mjs --execute-client` **exactly once**. Actual driver exit was **1**, and actual `run.json.result` is **FAIL**. The permission is **SPENT**. No second attempt, repair, alternative variant, recapture, smoke, server, SQL, full-suite or E2E execution occurred or is authorized.

The client collection and test-evidence subgate succeeded: **36 collected client files / 36 observed modules / 119 executed and passed cases**, with the complete observer/JSON join, exact `client (chromium)` identity, and actual raw zero retry/repeat/skip/todo evidence. This does **not** override the final failed execution gate and is **not an overall CLIENT_SUBSET_PASS**.

The sole retained diagnostic is classified **PRIVATE_PACKAGE_SCOPE_CONTAINER_DRIFT**, phase **post-execution-layout-proof**. After the private CLIs ran, private `workspace/node_modules` contained an additional **`.vite-temp`** entry. The reviewed exact package/scope-container validator rejects this entry. No claim is made about which individual CLI created it. Nothing was removed or amended to make the gate pass.

Actual timestamps are **2026-10-18 UTC**; the report intentionally uses the parent-requested `2026-10-17/working/` location. The parent supplied review acceptance and source-writer release, including acceptance of the direct-entry coverage qualification below. Historical reviews/staging permissions were not reused as execution permission.

## Exact authorization, invocation and bounds

Fresh exclusive current-UID regular **0600** release: `D/client-execution-release.json`.

- Client ID: `0ed14480-486d-4d8c-97bc-b671f6e0452e`.
- Fresh client UUIDv4 nonce: `987cf4bf-1815-4f0f-b13a-b3f2cab10844`.
- `issuedAt`: `2026-10-18T18:34:50.682Z`; age at dispatch **402 ms**.
- Distinct from spent SOURCE nonce `00d3edc9-34d0-4807-80c3-618c3491084e`.
- Exact `releaseGate(..., 'client')` key set; `parentRelease`, `sourceFinalReleased`, `noSourceWriters`, `independentReviewApproved` true.
- `authorizeSourceSnapshot:false`, `authorizeOneClientSuite:true`, `authorizeOneServerSuite:false`, `authorizeOneFullSuite:false`, `nativeBrowserAllowed:true`.
- Exact reviewed pins, staged SourceManifest and InputSHA bindings below.
- Actual exclusive `client-consumed.json` matches client ID/nonce and records `spent:true`.

Actual direct subprocess argv, with the private release path expanded:

```text
/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node --experimental-transform-types /Users/beowulf/code/demdis/juno/.dev/client-unit-0ed14480-486d-4d8c-97bc-b671f6e0452e/driver.mjs --execute-client --release-file /Users/beowulf/code/demdis/juno/.dev/client-unit-0ed14480-486d-4d8c-97bc-b671f6e0452e/client-execution-release.json
```

The caller used the **complete unmerged eleven-key** result of the actual pure `launcherEnvironment(D)` function, including the real-UID `__CF_USER_TEXT_ENCODING` marker. No inherited PWD, NODE_OPTIONS, provider variables or credentials were passed. Node was **v24.22.0**, with exactly `--experimental-transform-types` as the driver's Node flag. The driver was not detached. No package manager or `node --test` runner was used. This actual caller differs from historical Native88's tsx caller; that difference was accepted as unproven compatibility before this single attempt, not concealed as historical compatibility proof.

| Actual outer accounting | Value |
| --- | --- |
| Invocation count | **1** |
| Start UTC | `2026-10-18T18:34:51.084Z` |
| End UTC | `2026-10-18T18:35:43.211Z` |
| Wall duration | **52,127.021 ms** |
| Driver Node PID | `98963` |
| External launcher PID | `98957` |
| Driver exit / signal | **1 / none** |
| Driver test-run count | **1** |
| Outer observation fault | **false** |

External accounting is outside Root in the fresh exclusive **0700** directory **`/private/tmp/juno-client-once-bshj3u84/`**. `intent.json` was exclusively written/fsynced **before** dispatch, with count 1, exact argv/environment/nonce/bindings. `node-pid.json` records the subsequent actual PID. `command-status.json` records exit, duration, descendant observations and fixed safe capture phase. The full actual child stdout/stderr was captured from dispatch into exclusive **0600** `child-stdout-stderr.private.log`, never dumped to tool output. The launcher and read-only audit sources are retained there at 0600; **do not rerun the launcher**.

## Pre-dispatch checks and source bindings

Precheck required the exact legitimate preparation/SOURCE-stage top-level artifact set. There was no prior client release/receipt, run, lifecycle, collection/result/observer output, runtime directory, fake `.dev.vars`, transformed configuration or native artifact. Legitimate SOURCE-stage evidence was not mistaken for client execution evidence. Unexpected preconditions would have stopped without repair.

Checked current private identities/modes, all 519 pins including the native binary before launch, actual staged records, coherent source-before/source-after-capture/snapshot equality, all 1,242 copied-source hashes, current Root InputSHA, dynamic selected/untracked inventory, all 21 PG metadata paths, seven selected metadata records, declared package links/manifests and exact package/scope containers. The initial workspace contained exactly 1,242 regular source files and 76 package-only symlinks; real directories were 0700 and files 0600. Dependency links were not recursively followed.

| Bound identity | SHA-256 |
| --- | --- |
| Reviewed `pins.json` — 519 entries | `f184f3240e7592888e2d864179d05cde6ca29d89fb628e30208780ad505602e6` |
| Reviewed `driver.mjs` | `7d1449fd91f95f45d35264fb27a21cf3c2975780a971d35a946b008d65600f35` |
| Stage SourceManifest digest | `7f1551684d36728be544daa619ed63c4baedf5fb01566bc5e11a3bad542263ab` |
| Execution InputSHA | `0940bfa93086da47d3b5a7f63f16ae0be729ee6f6944151150afc77528416989` |
| Raw `snapshot.json` | `d3413982e2a7a7076fed77c2c6884651aa88cc09fb1bff60b544b5198604e28d` |
| Raw `stage.json` | `856d332b9a8512603e16d466b13beb63bfa9a93cdc512863d2bbdfb4df1274cb` |
| Raw `expected-files.json` | `ff037f71430fe46867b647bbfaebacf188b50e43185c9e7bed15610bf860a371` |
| Raw `dependency-links.json` | `d0e75b2cb7709dcb138fa41d92ebff8ec31436e27bd5fa2d5bd2f1accfb7a280` |
| Raw `installed-clis.json` | `cc351823671ecc9c1be9e3113ff67fa647ae6020b600870ba5a9848067900756` |
| Raw `local-plugin.json` | `d6ea5f2fd4c522a81aecf58357940dc91fcee1648f76bc707de4b2fd4392a595` |

These record hashes are bound into external `precheck.json` and `intent.json` and were unchanged after execution. No capture or private source overwrite was performed by the launcher. Review-only Root changes after capture are intentionally excluded by InputSHA; no whole-Root/full-manifest-equals-capture claim is made for later review documents.

### Parent-accepted direct-entry coverage qualification

Read actual new installed-CLI/plugin records, owning installed package manifests, canonical entry resolution, actual package names/versions and current entry hashes. New records match old4dc's retained records. The following parent-bound entry hashes were checked **before the one dispatch and after it**:

| Direct entry | SHA-256 |
| --- | --- |
| Vitest 4.1.10 | `39db22f579acf5639bbb17a261408debbde03f4692c0c439e77e7f13aeba74d6` |
| Paraglide 2.23.2 | `2239f1d676e39c535982e82ac7c56d735e8b8d5b229dd060f547f848441d2975` |
| SvelteKit 2.70.2 | `9d2634a3aee36b0fa55994afe3bb143443f78fd4572d4e673962f1f9551689df` |
| Local message-format plugin | `7776febfd7000276e434ca32ccf4ca826c00dc94bee1f295c0bb716d6e9e7451` |

Their owning manifests are reviewed-pin-covered; **the direct entry files are not individually in the 519 reviewed pins**. This execution uses the parent's explicit acceptance of new-stage/old4dc/current-entry agreement and extra entry-hash binding, not a new individually-review-pinned claim. Drizzle CLI was not run; its historical hash is server metadata only.

## Actual execution and joined test evidence

The only private orchestration commands recorded by the actual driver were:

| Command phase | Actual PID | Exit | Exact owned group stopped |
| --- | ---: | ---: | --- |
| Paraglide compile | 98982 | 0 | true |
| SvelteKit sync | 99015 | 0 | true |
| Vitest client list | 99105 | 0 | true |
| Vitest client run | 99237 | 0 | true |

Both Vitest commands used the reviewed common vector `--project client --mode test --configLoader runner --maxWorkers 1 --no-file-parallelism`. Run retained default and JSON reporters and added the observer; no test defaults/assertions/timeouts/retry/selection settings were changed. No manual failed-CLI rerun occurred.

Independent read-only reconciliation repeated the pure collection and observer/JSON joins over the **actual retained artifacts**, not inferred CLI stdout:

- Exact dynamically selected 36 client filenames in collection, run start, collected modules, completed/final modules and JSON files.
- Actual runtime project **`client (chromium)`**, consistent numeric module/test identities, one completion per collected case, per-file and aggregate count equality.
- **119 observed cases and 119 executed/passed cases**; JSON total/pass **119**, failed/pending/todo **0**.
- All actual observer case results have raw `retryCount:0`, `repeatCount:0`, passed state, no flaky/error/skip/todo, and accepted execution mode. The reporter's raw/public agreement and fail-closed artifact validation were exercised by the reviewed path; JSON's missing retry fields alone are not used as proof.
- Both JSON destinations were exclusively precreated at 0600 before Native/CLI work; their retained descriptor identity/mode checks ran before the driver's JSON parsing. All final evidence records inspected remain current-UID regular single-link 0600 files.

`run.json.analysis.result` is therefore `CLIENT_SUBSET_PASS` **only for this test-evidence subgate**. `run.json.result` remains **FAIL**, not promoted by the analysis field or four CLI exits of zero. The 143 server filenames and 21 PG metadata filenames were **not selected or executed**. Filename inventory is not a count of passing tests.

## Failed gate, stability and disposition

The actual retained private diagnostic has **0 primary, 0 cleanup and 1 observation error**. Its fixed safe class is **PRIVATE_PACKAGE_SCOPE_CONTAINER_DRIFT**, with candidate stack locations `driver.mjs:21` and post-execution `driver.mjs:116`. No raw errors, stack text, URLs, DSNs or environment values are published here.

Read-only inspection confirms the root private package container remained 0700, retained all declared entries, and gained **`.vite-temp`**. All 76 package links still resolve to the staged targets and their owning-manifest hashes still match. The failing validator is the exact-entry container check, not an observed installed package-content change. `.vite-temp` and all its contents are retained. No validator relaxation, deletion, chmod repair, source fix, repinning or second run occurred.

Other post-execution checks:

- Root execution InputSHA unchanged; before/after execution source records are equal for this attempt. This report is written afterward and is review-only.
- No unexpected change in the 1,242 captured private source paths outside the two authorized private configuration transforms.
- Full actual Vite bytes equal the reviewed cache/connect-only patch of unchanged Root source; inverse reconstructs original. Actual Wrangler bytes equal the reviewed patch with both generated fake Hyperdrive overrides.
- Both fake database URLs validate as UUID-owned NONREAL credentials at **127.0.0.1:1**. No real credential/admin input was read or used.
- All **seven** selected Root/package metadata records are unchanged, including hash/size/mtime observations.
- All 519 reviewed pins, the four additional parent-bound entry hashes and all bound stage/snapshot/inventory/dependency records revalidated after execution. The driver's final container error occurs before its final pin call; the external independent postcheck supplies this final pin validation rather than falsely claiming the driver reached it.
- Final non-following candidate-tree permission audit: **2,096 regular files, 400 directories, 76 symlinks**, no non-0600 regular files, no non-0700 real directories, no unexpected special objects. This is the observed candidate tree, not a recursive integrity audit of linked installed dependencies.

### Physical closure AND

The actual native journal records one retained native PID **98977**, actual API attachment, SDK resolution, native endpoint proof, child-close and finally `runtime-proven {allStopped:true}`. `run.json.runtimeStopped:true` and no cleanup diagnostic accompany that event. The reviewed runtime's successful stopped assertion requires **early retained PID AND actual BrowserServer API identity/close AND exact owned group stop AND creation-time native HTTP close AND every accepted/upgraded socket close AND every owned handle/startup certainty**. It does not accept browser exit, an empty process list or HTTP close alone. Individual socket counts are not emitted, so none are invented here; closure evidence is the actual successful conjunctive helper path plus journal/diagnostic outcomes.

The four CLI group closures also succeeded. External sampling retained ten actual descendant PIDs (including launcher helpers and Native/CLI descendants); all sampled descendants and driver PID were absent after driver close, with no observer fault. A subsequent exact-PID observation found external launcher PID **98957** absent as well. External absence corroborates, but does not replace, the runtime's API/group/native-transport/socket/startup conjunction. No broad group kill or manual cleanup was performed.

**Resources disposition: runtime closure proven; private evidence/workspace/configuration/caches retained. Overall failure is the post-execution private layout invariant, not cleanup uncertainty.** The BrowserServer was the one reviewed parent-owned public-ESM Playwright/Core **1.62.1** instance, observed before SDK/native startup and shared through collection/run. CLI native-browser spawn fallback remained denied; no second browser-server attempt occurred.

## Retained evidence hashes

| Artifact | SHA-256 |
| --- | --- |
| `D/client-execution-release.json` | `1b64bc1f219d82a8006903c54ae05f3c28e0affcccc5f965845b6683ebb5067a` |
| `D/client-consumed.json` | `76532c85a5164b020c6238e2e6cbae2f6a0ea6d47ec82427ece9699b2cf20858` |
| `D/run.json` | `f8b857e3f6d3e266757c3659df5a44f7e8b172641b32ff50b31df247dffd468a` |
| `D/client-observation.private.json` | `e9504e2f601b6d48248be3a915ec7fe604bd4de6c99a5c7b1f622c0b877478c1` |
| `D/collected-files.private.json` | `be72b752150f0f5e5568514467692962947d31320510712383eb571093c4434f` |
| `D/vitest-results.private.json` | `6e86e63ce96da0bc54329f09992aef624eb7409e60ea19eddaf81a711a0ad0d3` |
| `D/diagnostic.private.json` | `04045750d057a8d810107fd13c5b63e7bbab4e8b78bec9c354a1891bab093507` |
| `D/lifecycle.ndjson` | `79e1bdb9ae563bfcd874bbf98720811711fb5746d0ee43e8a852211c89ef2d11` |
| `D/vite-transform-proof.json` | `b0c217de229119c006f7856214803a2066fe23ee3293263dcc6376032d1aabf4` |
| Both `D/source-before-execution.json`, `D/source-after-execution.json` | `03553f4ee05cea3cdccceaafaf6adaaa2878d1cd50d883a6106a608b00d65cc8` |
| Both `D/metadata-before-execution.json`, `D/metadata-after-execution.json` | `aa6f84386b9cb57f61f990fc8766d8c54c26342fd16671efd19c0da0cf1ecb7c` |
| External `intent.json` | `23f26af33540e376af8b0d6afbec9a42ce0836277b8fbcd95d48a36cabbb7689` |
| External `command-status.json` | `fda0f21ffee16e1da4083a1df09b89a29baaf4d3fac4e643fc00ae539e4db677` |
| External `child-stdout-stderr.private.log` | `7aff92679ea62110b023d65f44a366e71db3ca5650ecb3cdf09cce8ee1ae080d` |

External `audit.json` retains the independent actual join, stability/configuration checks and safe lifecycle records. Its initial diagnostic classifier recorded the observation as unclassified; subsequent read-only location/fixed-literal checks resolved it without changing the run or diagnostic. `final-evidence.json` retains that confirmed safe class, release/receipt match, permission audit, absent-launcher observation and external-record hashes. These are read-only observations, not another execution attempt.

## Remaining scope and ownership release

**Server suite, all 21 PG cases, SQL/maintenance, full-suite and E2E remain pending/unrun by this permission.** Real maintenance credential approval remains **PENDING**. No SQL client, DB connection/probe, migrations, fixtures, admin URL, real credentials, Root development session, app/5184/auth/dev-cli or external HTTP target was accessed. The only browser/HTTP work was the reviewed owned client-unit fixture path. No install/download/bootstrap/package manager, unrelated config evaluation, source recapture or code/config/schema/test edit occurred. No commit was made. This canonical report is the only Root file written by this executor.

Parent-reported Root data disposition remains unchanged and was **not retested**: Root 7 Themis EN / grants 0 / C archived exception. Historical **original three Native FAIL, Native4 PASS and both 0-of-19 E2E outcomes** are not rewritten or superseded by these 119 passing client cases.

No remediation or follow-up execution is scheduled. A future proposal would need its own review and explicit new authority; this spent permission authorizes **neither a second client attempt nor any server/SQL attempt**.

**Canonical report ownership is released at this handoff; no further writes or follow-ups are planned.**
