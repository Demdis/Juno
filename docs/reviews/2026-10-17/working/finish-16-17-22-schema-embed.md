# Source-only 16/17/22 schema/embed bundle — finite implementation handoff

## Final source-only handoff

The completed independent review supersedes the partial readiness statements below. Verdict: **CODEVERIFIEDWITHRECORDEDPROCESSDEVIATIONSANDHISTORICALTESTCONCERN**. Historical failures and incomplete author proofs below remain part of the record, not current acceptance failures.

- Independent focused server: **667 passed / 14 skipped**; managed Chromium: **57 passed**; one ordinary uninstrumented whole run: **1205 passed / 84 skipped**, without retry.
- Fresh official localization compile and normal Node build each passed once, bound to the final **146 paths**, unchanged before/after. **112 protected predecessor paths** remain byte-exact; the schema/migration source matrix is **STATIC_SOURCE_MATCH**.
- Final source and index integrity, raw-versus-serialized index representation, historical gate limitations, warning categories and open process concerns are documented in `verify-16-17-22-schema-embed.md`, with the direct matrix in `verify-16-17-22-ddl-source-matrix.md` and the test chronology in `fix-16-17-22-retired-route-tests.md`.
- Historical HTTP failures remain causally unresolved despite clean subsequent runs. Recorded privacy/process deviations remain OPEN. Historical binary-index equality and saved-auth/browser byte equality are not retroactively established.
- This is **source-only code verification**, not full-ticket closure, PostgreSQL/migration-runtime certification, stability or privacy-clean approval. No migration/database operation, commit or deployment was performed in this slice. The source artifacts were preserved; their historical application elsewhere is not restated as never having occurred.


Status: IMPLEMENTED SOURCE EXTRACTION; VERIFICATION INCOMPLETE. Not ready for independent review. SQL/DDL NOT APPLIED.

## Source scope and compatibility proof
- All 33 approved paths extracted from the prior consistent frozen snapshot, not mutable Root. Two bounded protected exceptions: embed navigation removal and one distribution message-domain registration. Whole existing 0022 SQL/snapshot/journal copied with exact frozen bytes.
- Candidate `conversation-analysis-request.ts:66` conflict target is organization/conversation on `conversation_analysis_request`; candidate `repositories/conversation-reports.ts:183–188` conflict target is organization/conversation/report on `conversation_report_analysis_request`. Neither is the dropped `conversation_exploratory_analysis_run_active_uidx`. Exploratory insertion sets the existing requested actor and uses no explicit ON CONFLICT target. No repository actor/cohort/report lifecycle policy was imported.
- Participant repository diff was checked for excluded canonical/provenance/replay/receipt changes; none occurred in changed hunks. Event extraction includes only presentation policy/data-map additions and retains the independent pre-existing moderation payload. Sidebar excludes Root overview/gating and rail changes.
- Project settings preserves all prior 31 domain patterns and appends exactly `./messages/conversation/admin-distribution/{locale}.json`. Six frozen locale catalogs copied; official compile required before type validation.

## DDL ↔ minimal TypeScript field matrix
| DDL boundary | Minimal matching schema support |
| --- | --- |
| conversation_embed_placement | authorizationMode default legacy, explicit conversation source/no-host/nonempty origins, optional description/name checks; remove name uniqueness |
| conversation_report | nullable name; outputCardIds default empty array; matching checks |
| conversation_exploratory_analysis_run | actor-active unique index includes existing requestedByUserId |
| cluster_result_card_output | scoped aggregate row, result CASCADE/card RESTRICT composite foreign keys and version/card validation; schema export only |
| organization_event | presentation-updated allowlist and typed policy/payload only |

## Gate execution
- First focused server run: 8 files passed; 126 tests passed; 14 default skips. No database or migration executed. SQL/schema AST and SSR doubles do not prove stored history or real database behavior.
- Initial type gate: 28 errors / 4 baseline warnings, consisting of uncompiled new distribution messages and a sidebar extraction continuation defect. Sidebar continuation corrected; subsequent results below supersede this attempt. No outside-scope fixture/DTO failure was demonstrated.
- `check`: exit code 1.
- `owned-tests`: exit code 0.
- `official-i18n-compile`: exit code 0.
- `types-after-compile`: exit code 0.

## Remaining verification and process limits
- Prior 27-server/5-managed-browser regressions, fresh whole-suite skip counts, full localization/global-ID/placeholder/accessibility/Slovak terminology audit, exact protected-115 comparison, comprehensive independent source review, and final lint/build/type confirmation are required unless explicitly recorded as completed above.
- Four retired actions and mode/origin behavior have owning test coverage; independent permission/source-boundary and semantic/keyboard review are not certified by the passing test count alone.
- No new agents, wider 07–12 source, v1 work, SQL execution, migrations, real database, worker/jobs/analysis, provider requests, browser authentication, dependencies, commit, deploy or release.
- Lifecycle decisions 11/21 remain pending and are not activated. No full-ticket, migration-runtime compatibility, stored attribution or release claim.
- Prior process deviations remain OPEN. Saved-auth/browser byte equality is NOT ESTABLISHED; those files were not inspected or operated on. No full privacy-clean claim.
- Private gate stderr/stdout retained outside candidate. A local helper filename shadowed a standard Python module during the first gate-launch attempt; renamed privately and rerun. It performed source-only inspection, not product execution.

## Root preservation
- Shared frozen migration/schema changes at final comparison: 0.
- Root source and candidate index were not intentionally edited; only this review report was written in Root. Initial report retained hashes but not an initial byte copy/hash of either index, so no retrospective index-byte equality claim.
- No runtime, saved-auth or browser-state operations were performed beyond the prior PID existence probe.

## Current candidate path hashes
| Technical path | Current candidate SHA-256 |
| --- | --- |
| `drizzle/organization/0022_tired_rocket_raccoon.sql` | `7d0edacf41da176edbf1d2cc4c685bb3b86681594f6da54eb33f3364da7dec12` |
| `drizzle/organization/meta/0022_snapshot.json` | `d630f5fa00b0424f3bd3fc98f0c89ac25dc43756d6b72bfb620fc82534a47e65` |
| `drizzle/organization/meta/_journal.json` | `9089897a0367356232b665ef06e2732c357e341881ec946bb99ca577d40f0ce4` |
| `messages/conversation/admin-distribution/cs.json` | `bc31a8f6d2d7952b279726f4574ecb9b4e31f06f95e718c995e52a03f46b35ba` |
| `messages/conversation/admin-distribution/en.json` | `e5eb041b7945ac6a294e22302a8496a80900cc7f77fbfb1be1b2d749ce6623ad` |
| `messages/conversation/admin-distribution/hu.json` | `9540ac718bb789dd4f1233fbb80cc1c5fe261d0a01104e2b8d2aa005fdbc0a28` |
| `messages/conversation/admin-distribution/pl.json` | `4b535318505faaf51a4a22392f7614333c9290a998c069e59614dd91ccf1227b` |
| `messages/conversation/admin-distribution/sk.json` | `93ea81a2e592e6e62fea228cc0bb8335622d0347deabaa916c9e67c37ac3f6d5` |
| `messages/conversation/admin-distribution/uk.json` | `a8cde643e1e291b057a40c238043f473ecb9d830a662760dce828e7b95a2af6c` |
| `project.inlang/settings.json` | `eb5f4dc4f1274cbe6f494feb34f893f1461ba4bc2ab42dcabb00b6fd21e0dc32` |
| `src/lib/components/organization-admin-sidebar.svelte` | `c705533faa8026d0a70a3a1954daf7bb2dd8fdb69a08de1797f9573031af29c1` |
| `src/lib/embed/placement-origins.spec.ts` | `1ca9aabbcef0967a668ec8b4a3014776109c61bb4c94a1b4c26dc23826a94694` |
| `src/lib/embed/placement-origins.ts` | `7cbcd3ca51369d86619610155a15914952cbc35fdfae2875bb92d910b588e6eb` |
| `src/lib/server/db/organization/analysis-card-output.schema.ts` | `b5c82852af8ad15ff17287f25e40354b201a32dc889283bbdbb48ce96e6e5e01` |
| `src/lib/server/db/organization/analysis.schema.ts` | `5e83b3984a062030bd6d005caaefdb271a93ac58d1c6192eeee9816c9786cd30` |
| `src/lib/server/db/organization/conversation-embeds.schema.spec.ts` | `978250c4e6eaf11b2af650760a5d13ce0d30423f345c8285f3561b1eb5b845e8` |
| `src/lib/server/db/organization/conversation-embeds.schema.ts` | `8a62c7d281f643c3f26b59325a3a3ee79195cf7740ac885823dcd1e4dc042801` |
| `src/lib/server/db/organization/conversation-reports.schema.ts` | `6ac21a51c64b30517553915e90fe721bb9a6de870268f8a91be68ae89364638a` |
| `src/lib/server/db/organization/events.schema.ts` | `12e56eb3806c53addbd207b4816c3a1a22d9be8a8046680dbdb3fff1aa9ce254` |
| `src/lib/server/db/organization/schema.ts` | `4f3597e152f4e29f3c1d45498a791e16d17f94648daa12f3a7a69bd3b8f0378c` |
| `src/lib/server/organization-events.spec.ts` | `3ae0ef4bab5075f6f414d2755fbb136be4289590509a0a929c05b67c42fcb031` |
| `src/lib/server/organization-events.ts` | `e4b8f9d09267da6a0e65565d8a022263f4037d9cc4d0c4e858d8ffb77e93b324` |
| `src/lib/server/repositories/conversation-embeds.spec.ts` | `5c7d6e4d8b65ca1b6d7522eb557933bab782219cb1fb5982ce78b0f67a370b40` |
| `src/lib/server/repositories/conversation-embeds.ts` | `f8618f824c7bce7d3a7723dbeedf9b42c5cd4610c95ece054ba80f22eef7f6d3` |
| `src/lib/server/repositories/participant-conversation-embeds-mode.spec.ts` | `6ae71031fa1d0fd57b43ac4d1c8e7efa7f52fce820a526ca71ee15fe21ba2ec2` |
| `src/lib/server/repositories/participant-conversation-embeds.ts` | `7f5b670a3e74aa82f9aa866a58780ce48398a94d61f4feba739d99b873955015` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution/+page.server.ts` | `880d3229d8c6eb2148446ace4a0d13cb7c0ec6664be0ed24da6554751a66bcb2` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution/+page.svelte` | `e5c487099095eda1bb609d77544f417c5092a2a36d9114c5e2ed16e2f8d14e23` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution/legacy-revocation.ssr.spec.ts` | `0982bd7ce8f83c3e4e94cc71a529ff09a686e85aa92d7ed32a9b06c2892c004b` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution/page.server.spec.ts` | `c6ccde4e23c33dba7c283dbab75c7ee7614316f465d32b81a8c104500de0d11a` |
| `src/routes/(org)/o/[organizationSlug]/admin/settings/embeds/+page.server.ts` | `96a4fd959b6d255498c0120d51666f35fbe083a28d3496332ec9b1748d79db28` |
| `src/routes/(org)/o/[organizationSlug]/admin/settings/embeds/+page.svelte` | `0f5de6a74d1dcfc9d30c1d0f762e51e074255f972873fa19a496dcf4b74d5c46` |
| `src/routes/(org)/o/[organizationSlug]/admin/settings/embeds/page.server.spec.ts` | `f704325104cbd993592eb00c3dfd8de8ac2a957709564af09fff9f506097ee39` |

## Full frozen path manifest

| Technical path | Frozen Root SHA-256 | Candidate preimage SHA-256 |
| --- | --- | --- |
| `drizzle/organization/0022_tired_rocket_raccoon.sql` | `7d0edacf41da176edbf1d2cc4c685bb3b86681594f6da54eb33f3364da7dec12` | `ABSENT` |
| `drizzle/organization/meta/0022_snapshot.json` | `d630f5fa00b0424f3bd3fc98f0c89ac25dc43756d6b72bfb620fc82534a47e65` | `ABSENT` |
| `drizzle/organization/meta/_journal.json` | `9089897a0367356232b665ef06e2732c357e341881ec946bb99ca577d40f0ce4` | `fdbb6c10162482a19bf1bee6c4f6da59146df1da5cb9ee7b3c89c781946edff5` |
| `messages/conversation/admin-distribution/cs.json` | `bc31a8f6d2d7952b279726f4574ecb9b4e31f06f95e718c995e52a03f46b35ba` | `ABSENT` |
| `messages/conversation/admin-distribution/en.json` | `e5eb041b7945ac6a294e22302a8496a80900cc7f77fbfb1be1b2d749ce6623ad` | `ABSENT` |
| `messages/conversation/admin-distribution/hu.json` | `9540ac718bb789dd4f1233fbb80cc1c5fe261d0a01104e2b8d2aa005fdbc0a28` | `ABSENT` |
| `messages/conversation/admin-distribution/pl.json` | `4b535318505faaf51a4a22392f7614333c9290a998c069e59614dd91ccf1227b` | `ABSENT` |
| `messages/conversation/admin-distribution/sk.json` | `93ea81a2e592e6e62fea228cc0bb8335622d0347deabaa916c9e67c37ac3f6d5` | `ABSENT` |
| `messages/conversation/admin-distribution/uk.json` | `a8cde643e1e291b057a40c238043f473ecb9d830a662760dce828e7b95a2af6c` | `ABSENT` |
| `project.inlang/settings.json` | `e5ccd4fc83a194137790f1fadab8f59fa242a38fd56b75b129b24f4be41a0c08` | `2f188db86962346637b752fce0b1aa3926151f44596871228993a3547a6de463` |
| `src/lib/components/organization-admin-sidebar.svelte` | `c9e170f880292f2d931632629226353f48bca505ea2f6c0b39c5ec86e289d82e` | `b704b0bdd877f794f9b96f062faa686edf7b568c76194298a4140baca9ee4a0c` |
| `src/lib/embed/placement-origins.spec.ts` | `1ca9aabbcef0967a668ec8b4a3014776109c61bb4c94a1b4c26dc23826a94694` | `ABSENT` |
| `src/lib/embed/placement-origins.ts` | `7cbcd3ca51369d86619610155a15914952cbc35fdfae2875bb92d910b588e6eb` | `ABSENT` |
| `src/lib/server/db/organization/analysis-card-output.schema.ts` | `b5c82852af8ad15ff17287f25e40354b201a32dc889283bbdbb48ce96e6e5e01` | `ABSENT` |
| `src/lib/server/db/organization/analysis.schema.ts` | `5e83b3984a062030bd6d005caaefdb271a93ac58d1c6192eeee9816c9786cd30` | `9fee525ba6945ce0a90a7303dedc01848cdef0409c98151d0ea3fe6ca40f6fc4` |
| `src/lib/server/db/organization/conversation-embeds.schema.spec.ts` | `978250c4e6eaf11b2af650760a5d13ce0d30423f345c8285f3561b1eb5b845e8` | `718d95447e36228d066cac9e1646b7999f8d0df5755866e518c6e30b0d2165c5` |
| `src/lib/server/db/organization/conversation-embeds.schema.ts` | `8a62c7d281f643c3f26b59325a3a3ee79195cf7740ac885823dcd1e4dc042801` | `036e7396231dc38a54d9825bec2529fd5ce7f59aa05914d437a4078aad508902` |
| `src/lib/server/db/organization/conversation-reports.schema.ts` | `6ac21a51c64b30517553915e90fe721bb9a6de870268f8a91be68ae89364638a` | `0050c79a2d2cde4eef1e7868ecf7a9cb7aea3434fbf7dcf99b25b35b8577a6b2` |
| `src/lib/server/db/organization/events.schema.ts` | `12e56eb3806c53addbd207b4816c3a1a22d9be8a8046680dbdb3fff1aa9ce254` | `df2d65363b5d35487e64e9f8f5fc80ed1269cc928017f25689e8d5aba4102294` |
| `src/lib/server/db/organization/schema.ts` | `4f3597e152f4e29f3c1d45498a791e16d17f94648daa12f3a7a69bd3b8f0378c` | `6194d9284c44f420afd22d33f03b2ccb629ded19f99897308e127ba474193cd2` |
| `src/lib/server/organization-events.spec.ts` | `3ae0ef4bab5075f6f414d2755fbb136be4289590509a0a929c05b67c42fcb031` | `c2dd1807af440517f4c5bfa6590623fda9cec88afe56cbfbd3f73e9e03469bd7` |
| `src/lib/server/organization-events.ts` | `7d347e843f24034c096b4cba45e7888f1c1da6942dcc0d594bfd6e7bc729554e` | `64916fada92314678a199b668175bd82c2411b60f9bf37a2d1f949d0437558af` |
| `src/lib/server/repositories/conversation-embeds.spec.ts` | `5c7d6e4d8b65ca1b6d7522eb557933bab782219cb1fb5982ce78b0f67a370b40` | `825c6c900feef4965b6f5fbb2708d5cfbb60dbc2393d52b596f2e210bd5c1f7f` |
| `src/lib/server/repositories/conversation-embeds.ts` | `f8618f824c7bce7d3a7723dbeedf9b42c5cd4610c95ece054ba80f22eef7f6d3` | `56c7f693b98c77147a2823787bd277cb91130fdf7a56c1a169eb802d8ed1dc00` |
| `src/lib/server/repositories/participant-conversation-embeds-mode.spec.ts` | `6ae71031fa1d0fd57b43ac4d1c8e7efa7f52fce820a526ca71ee15fe21ba2ec2` | `ABSENT` |
| `src/lib/server/repositories/participant-conversation-embeds.ts` | `7f5b670a3e74aa82f9aa866a58780ce48398a94d61f4feba739d99b873955015` | `48ccda6990bafaba69bef2e869c18d66b457959cd0e472591415733db35a19da` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution/+page.server.ts` | `880d3229d8c6eb2148446ace4a0d13cb7c0ec6664be0ed24da6554751a66bcb2` | `a0e084c15f78cfde57c55554ba1165cabae23a80c997f27dcf7c2ddf8e6cf362` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution/+page.svelte` | `e5c487099095eda1bb609d77544f417c5092a2a36d9114c5e2ed16e2f8d14e23` | `d0a4f262b4a6c5fc90fbc8008543ee537c6020a15484f89bf5ffce56f0bb9f49` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution/legacy-revocation.ssr.spec.ts` | `0982bd7ce8f83c3e4e94cc71a529ff09a686e85aa92d7ed32a9b06c2892c004b` | `ABSENT` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution/page.server.spec.ts` | `c6ccde4e23c33dba7c283dbab75c7ee7614316f465d32b81a8c104500de0d11a` | `af66157cc17f5d8d2d7c319f0817e23f9644c4b2135d58d0a22a4f5c9c82fdeb` |
| `src/routes/(org)/o/[organizationSlug]/admin/settings/embeds/+page.server.ts` | `96a4fd959b6d255498c0120d51666f35fbe083a28d3496332ec9b1748d79db28` | `42cdc5e006e058609747c8d571fe28483e20d3c43e43eedbed8a92319f4f4aff` |
| `src/routes/(org)/o/[organizationSlug]/admin/settings/embeds/+page.svelte` | `0f5de6a74d1dcfc9d30c1d0f762e51e074255f972873fa19a496dcf4b74d5c46` | `4703130f9a7f332984cf32ca943273175fdd0bcd1dd3465d143d45c94f60ae94` |
| `src/routes/(org)/o/[organizationSlug]/admin/settings/embeds/page.server.spec.ts` | `f704325104cbd993592eb00c3dfd8de8ac2a957709564af09fff9f506097ee39` | `c652586ba4f138be1d324de8b8c8e946f3f7f7d91c58b1cf3a032bd58193a6e2` |



## Remaining-gates execution update

Status: verification incomplete unless every remaining source-proof requirement is separately verified. SQL/DDL NOT APPLIED.
- Initial managed/whole attempts failed browser startup because an isolated HOME lacked the already-installed Chromium cache. No assertion failure was observed in the managed startup attempt. Rerun uses the existing ordinary cache via benign HOME only; no installation, saved browser state, authentication or product server operation.
- Exact migration SQL/snapshot/journal are excluded from formatting and regeneration. Only the approved project settings pattern formatting is corrected.

- `prior-server`: exit_code=0, Test_Files_passed=27, Tests_passed=541.
- `prior-managed`: exit_code=0, Test_Files_passed=5, Tests_passed=39.
- `whole`: exit_code=1, Test_Files_failed=2, Test_Files_passed=140, Test_Files_skipped=16, Tests_failed=3, Tests_passed=1202, Tests_skipped=84.
- `owned-lint`: exit_code=0.
- `owned-format`: exit_code=0.
- `whitespace`: exit_code=0.
- `node-build`: exit_code=0.
- `settings-format-fix`: exit_code=0.

Pending exact protected-115/sidebar/settings/participant/localization final proof consolidation; prior deviations remain OPEN. No saved-auth/browser byte proof.


## Final finite gate/proof evidence

Status: NOT READY FOR INDEPENDENT REVIEW. SQL/DDL NOT APPLIED; real migration compatibility UNVERIFIED.
- Prior selector: 27 server files / 541 tests passed. Prior managed selector: 5 Chromium files / 39 tests passed after existing-cache correction.
- Fresh whole run: 140 files passed, 2 files failed, 16 files skipped; 1,202 tests passed, 3 tests failed, 84 tests skipped. Default opt-ins were not enabled. Counts are measured, not summed from older runs.
- Owned ESLint, owned Prettier after one-pattern settings formatting, whitespace check, and Node build passed. Exact whole migration SQL/snapshot/journal were excluded from formatting/regeneration. Previously official localization compile and types passed (0 errors / 4 baseline warnings).
- Whole-suite failures are recorded at the following technical locations; no assertions were weakened and no outside-scope fixture was changed:
- `src/routes/(org)/o/[organizationSlug]/admin/discovery.svelte.spec.ts:224`.
- `src/routes/(org)/o/[organizationSlug]/admin/discovery.svelte.spec.ts:249`.
- `src/routes/(org)/o/[organizationSlug]/admin/settings/embeds/page.server.spec.ts:189`.
- The discovery component failures occur outside the approved 33 paths, despite the smaller managed selector passing. The retired-actions test failure occurs inside an owning path. A focused failure diagnosis/reproduction is still required before selecting a minimal correction; no unsupported claim of a required external hunk is made.
- Exact sidebar preimage proof could not be completed: the local reverse-diff reconstruction failed its captured SHA-256 assertion. This is a proof-helper failure, not evidence of a product regression. No preimage or protected file was overwritten to force equality.
- Six-domain key parity, placeholder parity, global-ID collisions, Slovak old-stem check and protected nonexception equality are reported below. Full visible/accessibility-copy audit and independent authorization/event/source-hunk review remain incomplete.
- Root source/index/runtime were not intentionally altered. Only this Root report was written; source/schema preservation is limited to the explicit hash evidence below. No initial index-byte baseline exists for this attempt, so no retrospective equality claim. No saved-auth/browser state inspection or byte-proof claim. All previous process deviations remain OPEN.

- `protected_baseline_count`: `115`.
- `protected_nonexception_unchanged_count`: `113`.
- `root_shared_schema_unchanged`: `true`.
- `whole_artifacts_frozen_exact`: `true`.
- `new_domain_locale_keys_equal`: `true`.
- `new_domain_placeholders_equal`: `true`.
- `new_sk_old_opinion_stem_count`: `0`.
- `new_global_id_collision_count`: `31`.
- `candidate_final_status_entry_count`: `120`.
- `candidate_head`: `b865449219fe04c546650c62bf36c90fb40041e2`.
- `candidate_branch`: `finish/ticket-01-access-guard`.
- `candidate_final_index_sha256`: `84c332a8f8208350d45d781e573ae3cf6165039435378dc67cc4f948a642d758`.

### Full actual final candidate status-path hash manifest
| Technical path | SHA-256 |
| --- | --- |
| `drizzle/organization/meta/_journal.json` | `9089897a0367356232b665ef06e2732c357e341881ec946bb99ca577d40f0ce4` |
| `messages/account/cs.json` | `45a0cf59af5541e6a416e6b9d490a9fd194ae451d245022ddc3b4baa8f227488` |
| `messages/account/en.json` | `b8f6ecd9fed60eb0169d38c3ebdb7c142a3b22417e21d491274f2813ba0367db` |
| `messages/account/hu.json` | `19545d4fda17a0a04bbdaced76a3da65b2bf7538bfcdc4512b05ef5e0aaed804` |
| `messages/account/pl.json` | `8e37b6384fed3b31bc403385d726d213983df26aa4c43bd460dcf4e0c5283586` |
| `messages/account/sk.json` | `ba5aac07c0c8002d494515fabe9a4d63b72b45bcfe7099eb4fb55849c7a12383` |
| `messages/account/uk.json` | `b3a25152917466da8808851fceb0993fcfc8b130bac82f5badb224fe263231d4` |
| `messages/conversation/admin-flow/sk.json` | `58d5f0a22cef38308832c4f297bf7d57b593384708fa0cf8e4821d12b8a6e29d` |
| `messages/conversation/admin-report-configuration/sk.json` | `4b2993382c224223d53eafabbf12d28085c1b5c9d576fa5534d1d85dac7e98ac` |
| `messages/conversation/admin-reports/sk.json` | `78b76e8b321a0e156eda222988b32920039ccfb13b629be1ae9608671117d7c7` |
| `messages/conversation/admin-settings/sk.json` | `f80c86d080e7b7961369331fd445cffd584800fa0ca6863b1c26e1507e056a0f` |
| `messages/conversation/ambassadors/sk.json` | `8d3a07af73de1f703b76997b49f82027da9ecc681637fb6e3ee4033d817c4e10` |
| `messages/conversation/clustering/sk.json` | `bb610cc262ea1c22c40e9f494c2c58b3dca1411214daff1bcac71d87ac050007` |
| `messages/conversation/export-options/sk.json` | `98ae2ba6db8a415d9bbf40a7b80f26dc40a5e8900591c57f93d2ee1ff17864ad` |
| `messages/conversation/public-report/sk.json` | `af5d93061f9cd1b4dabb0459ef296c71b569f9bf4b35a488b7155f1c211098d8` |
| `messages/conversation/results/sk.json` | `fa81bf83660243140b8d003abe3916e2cd3384f49bb455612af01114b46706ef` |
| `messages/conversation/statements/sk.json` | `6a85f43e93097771ac855da67605c010ae3a4e7094db7cdea1758697e4157e50` |
| `messages/organization-admin-activity/sk.json` | `17a56df2f10fb9ff06a42a3f125b488544f568c3e86248b60b321ae1919a1db4` |
| `messages/organization-admin/sk.json` | `4d22534a751f930c35504cae6cd5ae86ab534e668a05fbb0a7d7ef8b5ec3c551` |
| `project.inlang/settings.json` | `6a2d8953900fb87576fb821cf630157472a1504ce322b627a338587fae056725` |
| `src/hooks.server.ts` | `8d04230ca6c85682047c4a8caad34b9b8a93250cc1775934b3abf45be8896e38` |
| `src/lib/components/organization-admin-sidebar.svelte` | `c705533faa8026d0a70a3a1954daf7bb2dd8fdb69a08de1797f9573031af29c1` |
| `src/lib/sentry.spec.ts` | `d7f32215c2e92cc515a37513422a3b63d92f92ed5e9ece252a2a2ab5767ea0d5` |
| `src/lib/sentry.ts` | `1568d8eeccfaa50f3419a527c0afc1c5752a8ccbbc792ba6968e28b9642fdcac` |
| `src/lib/server/account-authorization.ts` | `b8ad45e6b045d9d07610967128cf0892a23b9185de3828c818b7cab469d81322` |
| `src/lib/server/auth-email.spec.ts` | `5df3459ad10770e27066a6041873e805e2f7c0237b01e326b762f03d302007e6` |
| `src/lib/server/auth-email.ts` | `ab10787c4c9cb33e80482f40a73fb3c9247b086eceade63abb73d09cfab1f685` |
| `src/lib/server/auth-redirect.spec.ts` | `0b2ed42aea6dd5c583cd6f7e2d9226831a0f7728854ae2d96b877d39b6b4c729` |
| `src/lib/server/auth-redirect.ts` | `e5c73cfe8f40c2a7de8303d7e340b7facdbc858b82eb16f2bfc7a49a895fcb24` |
| `src/lib/server/auth.ts` | `849b754e5e986d2f46515a0d010d0833cd0f21446cc2e6f5fde8349be56623e8` |
| `src/lib/server/db/organization/analysis.schema.ts` | `5e83b3984a062030bd6d005caaefdb271a93ac58d1c6192eeee9816c9786cd30` |
| `src/lib/server/db/organization/conversation-embeds.schema.spec.ts` | `978250c4e6eaf11b2af650760a5d13ce0d30423f345c8285f3561b1eb5b845e8` |
| `src/lib/server/db/organization/conversation-embeds.schema.ts` | `8a62c7d281f643c3f26b59325a3a3ee79195cf7740ac885823dcd1e4dc042801` |
| `src/lib/server/db/organization/conversation-reports.schema.ts` | `6ac21a51c64b30517553915e90fe721bb9a6de870268f8a91be68ae89364638a` |
| `src/lib/server/db/organization/events.schema.ts` | `12e56eb3806c53addbd207b4816c3a1a22d9be8a8046680dbdb3fff1aa9ce254` |
| `src/lib/server/db/organization/schema.ts` | `4f3597e152f4e29f3c1d45498a791e16d17f94648daa12f3a7a69bd3b8f0378c` |
| `src/lib/server/organization-authorization.ts` | `3c9c6cd76080c35bcee5028caaf6cfe5f669bc290ca641793301a8f89ab2c673` |
| `src/lib/server/organization-events.spec.ts` | `3ae0ef4bab5075f6f414d2755fbb136be4289590509a0a929c05b67c42fcb031` |
| `src/lib/server/organization-events.ts` | `e4b8f9d09267da6a0e65565d8a022263f4037d9cc4d0c4e858d8ffb77e93b324` |
| `src/lib/server/organization-navigation.ts` | `0b627f9483e5d6fac76ec6b32c1f587fee66b5cd43b4da20d17e744694f71684` |
| `src/lib/server/repositories/ambassadors.ts` | `7b019e28d55524555d18fb083428dcd7ebf294186def27994dd5ebe80ed97cb6` |
| `src/lib/server/repositories/conversation-embeds.spec.ts` | `5c7d6e4d8b65ca1b6d7522eb557933bab782219cb1fb5982ce78b0f67a370b40` |
| `src/lib/server/repositories/conversation-embeds.ts` | `f8618f824c7bce7d3a7723dbeedf9b42c5cd4610c95ece054ba80f22eef7f6d3` |
| `src/lib/server/repositories/organizations.ts` | `d958e31891c4c8986a45bf8651836d75605d2d950d3c28f7ecc24ad948b78e9c` |
| `src/lib/server/repositories/participant-conversation-embeds.ts` | `7f5b670a3e74aa82f9aa866a58780ce48398a94d61f4feba739d99b873955015` |
| `src/routes/(account)/+layout.server.ts` | `0d2e169f7d12b9db64530ef0d54240d0aa544cdc16eade31b126c8de907c7a9f` |
| `src/routes/(account)/account/+page.server.ts` | `367cdbc06813864dac60387e2fe47691ae812bce0e8ffa16a9de7fd686920332` |
| `src/routes/(account)/account/+page.svelte` | `04edccfc1a659065e1ac3434f6a7f73eedad80376e86cd14bf21988c719bfdd4` |
| `src/routes/(auth)/+layout.server.ts` | `e31b32f3ab12012a98545c3d461891cbffed708084155bc5c1e29eadd7601e8f` |
| `src/routes/(org)/o/[organizationSlug]/admin/+page.server.ts` | `5351cf48a3ef48def97e62448a180381167c8133fa289fb1499233486aa2a6d2` |
| `src/routes/(org)/o/[organizationSlug]/admin/+page.svelte` | `b08dfd8dc30925ced4966b7a4cbe6ea07447dd40e5448aadab4f95cc26b9356d` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/+page.server.ts` | `a268390aa657b31e4c5472586ed63d7cf51a1e78190562ef39bd75d6bc74beb6` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/+page.svelte` | `6c61112f9b1c893e42dff3579ee7cc26e4a4d64d63cffa02cb318b581623f4e7` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/+layout.server.ts` | `bb370b00b99e7bdf73aaf20f176fd44f66f5629be6f53d5ecf3c8fdaa9223f71` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution/+page.server.ts` | `880d3229d8c6eb2148446ace4a0d13cb7c0ec6664be0ed24da6554751a66bcb2` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution/+page.svelte` | `e5c487099095eda1bb609d77544f417c5092a2a36d9114c5e2ed16e2f8d14e23` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution/page.server.spec.ts` | `c6ccde4e23c33dba7c283dbab75c7ee7614316f465d32b81a8c104500de0d11a` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/+page.svelte` | `2e101cf9981b288063a8185b99a33b61f12cea17ec6b523fe7c33e1f1bd2759e` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/[statementId]/+page.svelte` | `7e4a32b2c4f938bf5b7d4e9d4aa09cb9bd4bf174ec1bb255eb18462ecbd4126b` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/new/+page.server.ts` | `af24455d46f76b15d2056b1795298f49697aea87424fcd7b7a2387262d31f988` |
| `src/routes/(org)/o/[organizationSlug]/admin/members/+page.server.ts` | `64b0714c6ffc71a3202ef3976c572604f613a9f80fc0d5f56e1d686efd776391` |
| `src/routes/(org)/o/[organizationSlug]/admin/members/+page.svelte` | `75f71f69a0c5b650e4b0266770c435993a1de42ed583f7c3f9f79ebee2baac03` |
| `src/routes/(org)/o/[organizationSlug]/admin/settings/embeds/+page.server.ts` | `96a4fd959b6d255498c0120d51666f35fbe083a28d3496332ec9b1748d79db28` |
| `src/routes/(org)/o/[organizationSlug]/admin/settings/embeds/+page.svelte` | `0f5de6a74d1dcfc9d30c1d0f762e51e074255f972873fa19a496dcf4b74d5c46` |
| `src/routes/(org)/o/[organizationSlug]/admin/settings/embeds/page.server.spec.ts` | `f704325104cbd993592eb00c3dfd8de8ac2a957709564af09fff9f506097ee39` |
| `drizzle/organization/0022_tired_rocket_raccoon.sql` | `7d0edacf41da176edbf1d2cc4c685bb3b86681594f6da54eb33f3364da7dec12` |
| `drizzle/organization/meta/0022_snapshot.json` | `d630f5fa00b0424f3bd3fc98f0c89ac25dc43756d6b72bfb620fc82534a47e65` |
| `src/lib/embed/placement-origins.spec.ts` | `1ca9aabbcef0967a668ec8b4a3014776109c61bb4c94a1b4c26dc23826a94694` |
| `src/lib/embed/placement-origins.ts` | `7cbcd3ca51369d86619610155a15914952cbc35fdfae2875bb92d910b588e6eb` |
| `src/lib/opinion-terminology.spec.ts` | `ad310d1638dedf562b1821907159f97f196e3d6b76a22a82b1bceea54e305de8` |
| `src/lib/organization-invitation-presentation.ts` | `43eebb26487e9a1661cdb6c79b11f2f658411369dae3c81ad5c6a412f667dc8f` |
| `src/lib/organization-invitation.spec.ts` | `832151fca8c6ecfbcdcbcd13c2a5679691d4aa1ebbf072b396f60f560204054b` |
| `src/lib/organization-invitation.ts` | `fa237cfaa26327d5eaa7b0a87fc9e493ec20b31e2ee2957a0bf43a84b9c3d9f1` |
| `src/lib/server/account-organization-discovery.spec.ts` | `2719d91d02cbe0ff91a72edee96f2e19bef7e26acb61de4186a760ec1f626285` |
| `src/lib/server/account-organization-discovery.ts` | `bc930755be5b9c5a149cfba590dad026bbc53649b29c9bc70cb89eb6192037e6` |
| `src/lib/server/auth-invitation-wiring.spec.ts` | `fde30115e604b9116347c49090bacda54f8d247e96ed2eaddf099f7d17ac09dc` |
| `src/lib/server/auth-organization-invitation-access.spec.ts` | `0eafae30565f020c9af2fb3dd8d0572f8e8217ab60722ea56f5ba63256c4d14b` |
| `src/lib/server/auth-organization-invitation-access.ts` | `e668493cc96178b05cdf3743901a06a650b63945c1fd22b048287f67f7a5ac93` |
| `src/lib/server/auth-organization-invitation-audit.spec.ts` | `9079cb94d0ea3ac6d2b4bb42f760dd7197c3d7412451e86a4cf0c927c26ecc3c` |
| `src/lib/server/auth-organization-invitation-audit.ts` | `e0ef30b63ae3c6c6610800998aa384068fbdaae0c375035c1a96a828afa39c85` |
| `src/lib/server/authorization-localization.spec.ts` | `fcda4c9b2a94d80e86f76751eb5993869e21054915550079ac1c1e99f646293a` |
| `src/lib/server/db/organization/analysis-card-output.schema.ts` | `b5c82852af8ad15ff17287f25e40354b201a32dc889283bbdbb48ce96e6e5e01` |
| `src/lib/server/organization-workspace-overview.spec.ts` | `7ea86d278b85190b41585c8fd1296218e8b2af76c023fc8e3fbafb6ed965c630` |
| `src/lib/server/organization-workspace-overview.ts` | `a902667fe2759b95c938972c5599d78dfca67ffe61355806b76614b3cfb8ef36` |
| `src/lib/server/repositories/organization-invitations.spec.ts` | `03d5d3f005f6d2116b10078643eb6fd8b797431009d4c726bf085a2de823f8bd` |
| `src/lib/server/repositories/organization-invitations.ts` | `6fc5dd172cbc9b15cfdbad0cb09aea2597a0647a23aa8c621b85cebfa9947dae` |
| `src/lib/server/repositories/organizations-discovery.spec.ts` | `117e2b2419dfe54a33732f7f40bfb0d083a8160c0e47c9f69f202e18cd17d6c4` |
| `src/lib/server/repositories/organizations-statement-metadata.spec.ts` | `97c5aee4990d79e1ab911fafb94cd162bda6cc301bdcc276f37221a63c83b409` |
| `src/lib/server/repositories/participant-conversation-embeds-mode.spec.ts` | `6ae71031fa1d0fd57b43ac4d1c8e7efa7f52fce820a526ca71ee15fe21ba2ec2` |
| `src/routes/(account)/account/discovery.svelte.spec.ts` | `cd510c7a462aade8a4fe5dbb8b014d506f9beb8afbc8e5c9341c6e9111c0d8e9` |
| `src/routes/(account)/account/page.server.spec.ts` | `4bf3c51812841ebc7d7c1eb3813808d4782d72f27cba56de250b87705bbdad3b` |
| `src/routes/(account)/layout.server.spec.ts` | `8e20b120129f0d2dcdb45c837f5a66f6782928ad2c1008ad965384bf6005554b` |
| `src/routes/(auth)/auth-continuity.server.spec.ts` | `f388653f6fba2c20fd4854e62bb2424ce6cd8b5d2955574f43a94bd0977799c5` |
| `src/routes/(auth)/layout.server.spec.ts` | `d402c44a21ed918fdc5d1537876a6aeff51da10187ca6f270ad10b2d33f15b87` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/access/+page.server.ts` | `582f454325af0c6dbabb0e58ca17788e777a7e8d85d0a7c31885a54a02e68a1c` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/access/page.server.spec.ts` | `9e84c9dcc0d0e3da48a798737fb41912dc6e0dbf92229d8903def3abc1b75af1` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/layout.server.spec.ts` | `4cc6d27184cb67ca99cfc3e5c909d06231cb5c6291252dab5174fab892ff3071` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution/legacy-revocation.ssr.spec.ts` | `0982bd7ce8f83c3e4e94cc71a529ff09a686e85aa92d7ed32a9b06c2892c004b` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/creation-permission.svelte.spec.ts` | `596dc6201562261263b4853efc1464bd448d3e082b5225e22cc0db200ffc065d` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/new/page.server.spec.ts` | `4e190f50f448d1e259762f561b3639fba2e0d61c5604219496f1a672ae01b80c` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/opinion-terminology.svelte.spec.ts` | `36c9aca52dbc7cecd24749ae37b76ce81377fb8aae3da5ee014634c887af5c08` |
| `src/routes/(org)/o/[organizationSlug]/admin/discovery.server.spec.ts` | `297b0c64f2c0401776452b7b9df332cdd702d09e2f7c7282be5cb899d54ff4e8` |
| `src/routes/(org)/o/[organizationSlug]/admin/discovery.spec-fixtures.ts` | `3f6dd592b55b6b531c7f0920c3c9b5ba46819e9ae555ca40e8517f75baf67969` |
| `src/routes/(org)/o/[organizationSlug]/admin/discovery.svelte.spec.ts` | `e80b7456370c59078393cc2a375f8665952f57164ed533f93b312d7aade9a853` |
| `src/routes/(org)/o/[organizationSlug]/admin/members/invitations-panel.spec.ts` | `0d8bab0fab0f28777509eccc63d655753cc0a212f2f11d530527ef6e046e3f94` |
| `src/routes/(org)/o/[organizationSlug]/admin/members/invitations-panel.svelte` | `174568c8a5b921c36b0a545beb544dbae5e5c28228ccd9254e07ae0534ef4543` |
| `src/routes/(org)/o/[organizationSlug]/admin/members/invitations-panel.svelte.spec.ts` | `89c37495a24dc849fb71f8ba907afa82eb056a9ec60526ca1e677f775dddfe03` |
| `src/routes/(org)/o/[organizationSlug]/admin/members/invitations.remote.spec.ts` | `3581556205b24efb50ca4ad7d0a3f7a90660c1a86caacb7d67ff3a7e6744c1be` |
| `src/routes/(org)/o/[organizationSlug]/admin/members/invitations.remote.ts` | `b2f145f98cca9302401ebd8fe1ebafdf6afeeeff2656143524faf139eb57bb7c` |
| `src/routes/(org)/o/[organizationSlug]/admin/members/members-loader.spec.ts` | `3a1ee2e074ef1fb7e8ca3d37ff2e4bd0f875052254c75e8099ee07f87beba33d` |
| `src/routes/(org)/o/[organizationSlug]/admin/members/members-page.svelte.spec.ts` | `bde5b882ebb44d515ed0b4dcd79d0ce54f725b5388dbf536d1ae90f8f2c9e63a` |
| `src/routes/(org)/o/[organizationSlug]/admin/sidebar-discovery.spec-fixture.svelte` | `32b0c1e449f0a539c6560638d40013da3f0f7e75c2f1d2ccd075a9a04e7f851e` |

## Global-ID collision detail

The preceding raw collision count included JSON metadata if present; the following excludes the metadata key and records whether the old English domain is registered. This is unresolved audit evidence, not permission to edit protected catalogs.

| Existing catalog | Message ID | Existing domain registered |
| --- | --- | --- |

Nonmetadata collision count: 0. No catalog correction made.

## Finite diagnosis-only follow-up

No product source/test edits, additional whole-suite/build runs, agents, SQL, database, saved-auth/browser-state operations or authorization waivers were performed. One explicitly permitted focused run selected exactly the two failing files through the normal existing server/client projects, with ordinary mocks and fresh managed browser context: 42 passed / 1 failed; retired route server file 25/25 passed, discovery client file 17/18 passed.

### Corrected failure accounting and discovery contract

The prior narrative incorrectly treated the two discovery stack locations as two independent failures. The actual whole-run split was ONE discovery client failure and TWO retired-route server failures. The focused run reproduces only the discovery failure.

- `admin/discovery.svelte.spec.ts:217–224` is the assigned-member negative navigation assertion: workspace administration links must be absent, including `conversation_embed_navigation_iframe`. Removing the retired link satisfies that absence requirement; do not remove or weaken this assertion. The `:224` location is also reported by the managed locator stack.
- `admin/discovery.svelte.spec.ts:239–249` includes the owner positive disabled-link contract: the links enumerated at `:241–245` must exist with `href="#"`. The entry at `:245`, `conversation_embed_navigation_iframe`, positively demands the removed retired organization embed navigation. Its former destination variable was `embedsHref` for `/admin/settings/embeds`.
- Minimal requested external test authorization: remove ONLY `conversation_embed_navigation_iframe` from that owner's positive disabled-link list at `:245`. Keep the overview, member-directory, settings and sources assertions and the assigned-member negative list unchanged. This is an obsolete navigation expectation, not evidence of a source 03 discovery regression. No such test edit was made.
- Generic workspace/assignment/member-directory/create controls are not the failing contract; the focused discovery file passes the other 17 cases. This does not replace runtime certification or waive any unrelated expectation.

### Retired-route whole-only failures

- The whole capture contains `HttpError` with status 410 and an exact-once permission mock assertion reporting two calls; the previously cited `:169` and `:189` belong to HTTP harness cases, not a new production authorization path.
- All 25 server cases pass in the one focused two-file run without source, test, generation or localization changes. The earlier full HTTP/action mock failure is therefore scope/order-sensitive in the captured execution, not a deterministic isolated failure of these guards. This alone does NOT establish the mechanism, so locale state, generated cache, leaked mock implementation and a production guard defect are not asserted as proven causes.
- The owning test uses `vi.clearAllMocks` rather than a complete implementation reset, but no evidence yet establishes that as the actual cause. Do not replace the exact-once assertion with a weaker matcher or alter independent authorization. No minimal source/test correction to this harness is justified by the finite evidence collected here; further targeted private call-origin instrumentation would require a separate authorized step. No additional rerun was performed.

### Sidebar proof resolved without product edits

The original private diff recorder buffered its `PATH` labels while child git processes wrote directly to the same file. Splitting on those labels selected the wrong/empty patch section, so the old proof helper reconstructed the frozen Root file instead of the captured candidate preimage. The corrected private helper selects the actual unified-diff header for the sidebar, reverses its hunks against the frozen bytes, and verifies the reconstructed SHA-256 against the original captured candidate hash.

The verified full-file comparison has exactly THREE deletion hunks: `PanelsTopLeftIcon` import (`:12`), `embedsHref` declaration (`:60–62`), and the obsolete navigation entry (`:113–118`, including `conversation_embed_navigation_iframe`). No insertions, whitespace normalization, other discovery changes or other legacy iframe changes occur. All remaining sidebar bytes are identical. This is a proof-only resolution; neither candidate nor frozen source was edited.

Status remains NOT READY FOR INDEPENDENT REVIEW. SQL/DDL NOT APPLIED and real migration compatibility UNVERIFIED. Prior deviations remain OPEN. Saved-auth/browser byte equality remains NOT ESTABLISHED.

Candidate changed paths since prior recorded final manifest: 0.

## Approved third protected exception and finite instrumentation progress

Status: INCOMPLETE, NOT READY FOR INDEPENDENT REVIEW. SQL/DDL NOT APPLIED. No production business/authorization changes.

- Applied the explicit parent authorization in `admin/discovery.svelte.spec.ts`: removed only the owner's positive `conversation_embed_navigation_iframe` enumeration entry and added an explicit owner absence assertion. The assigned-member negative enumeration is untouched. All other pre-existing test bytes are retained; the original test preimage is private.
- The single instrumented fresh whole run passed all discovery/client cases after this update. Its measured result was 141 files passed / 1 failed / 16 skipped; 1,200 tests passed / 5 failed / 84 skipped. This run is NOT a valid final HTTP gate: a diagnostic import of `node_modules/@sveltejs/kit/src/runtime/control.js` failed resolution and introduced five harness failures. These are instrumentation-induced failures, not five newly established application defects. There were no database/provider opt-ins or skips added.
- The actual existing private framework import is `node_modules/@sveltejs/kit/src/runtime/server/page/actions.js`, using `handle_action_request` through a native file-URL dynamic import; the test combines that with publicly imported SvelteKit error predicates and a mock request-bound organization context.
- The diagnostic class-identity probe could not execute because its control-module import did not resolve. Therefore public/native error-class inequality, module-cache lifetime, permission-call origin and a stable-module-lifetime fix are NOT established. No HTTP harness correction has been applied and no assertion/coverage reduction is authorized or made.
- Temporary diagnostic test changes were restored exactly to the pre-instrumentation owning test bytes. The five-error run must not replace the earlier genuine baseline of 1,202 passed / 3 failed / 84 skipped (one discovery and two retired-route failures). No retries or sequencing change was introduced.
- Remaining finite next step: resolve the actual public/native error-class definitions from the installed Kit public-export and existing action modules, then perform a targeted instrumented reproduction; do not speculate that class identity or generated-cache state is the cause. A fresh whole gate is still required only after an evidenced correction. Prior 541-server and 39-managed results remain bound to unchanged source rather than rerun.

Protected baseline count: 115; nonexception byte-identical count: 112 / 112.
Owner test changed opcode count: 2. Owning HTTP test instrumentation fully restored: true. Root shared schema unchanged: true.
- `updated-test-lint`: exit code 0.
- `updated-test-format`: exit code 1.

Final measured candidate status-entry count: 120. Full actual path/hash manifest:

| Technical path | SHA-256 |
| --- | --- |
| `drizzle/organization/meta/_journal.json` | `9089897a0367356232b665ef06e2732c357e341881ec946bb99ca577d40f0ce4` |
| `messages/account/cs.json` | `45a0cf59af5541e6a416e6b9d490a9fd194ae451d245022ddc3b4baa8f227488` |
| `messages/account/en.json` | `b8f6ecd9fed60eb0169d38c3ebdb7c142a3b22417e21d491274f2813ba0367db` |
| `messages/account/hu.json` | `19545d4fda17a0a04bbdaced76a3da65b2bf7538bfcdc4512b05ef5e0aaed804` |
| `messages/account/pl.json` | `8e37b6384fed3b31bc403385d726d213983df26aa4c43bd460dcf4e0c5283586` |
| `messages/account/sk.json` | `ba5aac07c0c8002d494515fabe9a4d63b72b45bcfe7099eb4fb55849c7a12383` |
| `messages/account/uk.json` | `b3a25152917466da8808851fceb0993fcfc8b130bac82f5badb224fe263231d4` |
| `messages/conversation/admin-flow/sk.json` | `58d5f0a22cef38308832c4f297bf7d57b593384708fa0cf8e4821d12b8a6e29d` |
| `messages/conversation/admin-report-configuration/sk.json` | `4b2993382c224223d53eafabbf12d28085c1b5c9d576fa5534d1d85dac7e98ac` |
| `messages/conversation/admin-reports/sk.json` | `78b76e8b321a0e156eda222988b32920039ccfb13b629be1ae9608671117d7c7` |
| `messages/conversation/admin-settings/sk.json` | `f80c86d080e7b7961369331fd445cffd584800fa0ca6863b1c26e1507e056a0f` |
| `messages/conversation/ambassadors/sk.json` | `8d3a07af73de1f703b76997b49f82027da9ecc681637fb6e3ee4033d817c4e10` |
| `messages/conversation/clustering/sk.json` | `bb610cc262ea1c22c40e9f494c2c58b3dca1411214daff1bcac71d87ac050007` |
| `messages/conversation/export-options/sk.json` | `98ae2ba6db8a415d9bbf40a7b80f26dc40a5e8900591c57f93d2ee1ff17864ad` |
| `messages/conversation/public-report/sk.json` | `af5d93061f9cd1b4dabb0459ef296c71b569f9bf4b35a488b7155f1c211098d8` |
| `messages/conversation/results/sk.json` | `fa81bf83660243140b8d003abe3916e2cd3384f49bb455612af01114b46706ef` |
| `messages/conversation/statements/sk.json` | `6a85f43e93097771ac855da67605c010ae3a4e7094db7cdea1758697e4157e50` |
| `messages/organization-admin-activity/sk.json` | `17a56df2f10fb9ff06a42a3f125b488544f568c3e86248b60b321ae1919a1db4` |
| `messages/organization-admin/sk.json` | `4d22534a751f930c35504cae6cd5ae86ab534e668a05fbb0a7d7ef8b5ec3c551` |
| `project.inlang/settings.json` | `6a2d8953900fb87576fb821cf630157472a1504ce322b627a338587fae056725` |
| `src/hooks.server.ts` | `8d04230ca6c85682047c4a8caad34b9b8a93250cc1775934b3abf45be8896e38` |
| `src/lib/components/organization-admin-sidebar.svelte` | `c705533faa8026d0a70a3a1954daf7bb2dd8fdb69a08de1797f9573031af29c1` |
| `src/lib/sentry.spec.ts` | `d7f32215c2e92cc515a37513422a3b63d92f92ed5e9ece252a2a2ab5767ea0d5` |
| `src/lib/sentry.ts` | `1568d8eeccfaa50f3419a527c0afc1c5752a8ccbbc792ba6968e28b9642fdcac` |
| `src/lib/server/account-authorization.ts` | `b8ad45e6b045d9d07610967128cf0892a23b9185de3828c818b7cab469d81322` |
| `src/lib/server/auth-email.spec.ts` | `5df3459ad10770e27066a6041873e805e2f7c0237b01e326b762f03d302007e6` |
| `src/lib/server/auth-email.ts` | `ab10787c4c9cb33e80482f40a73fb3c9247b086eceade63abb73d09cfab1f685` |
| `src/lib/server/auth-redirect.spec.ts` | `0b2ed42aea6dd5c583cd6f7e2d9226831a0f7728854ae2d96b877d39b6b4c729` |
| `src/lib/server/auth-redirect.ts` | `e5c73cfe8f40c2a7de8303d7e340b7facdbc858b82eb16f2bfc7a49a895fcb24` |
| `src/lib/server/auth.ts` | `849b754e5e986d2f46515a0d010d0833cd0f21446cc2e6f5fde8349be56623e8` |
| `src/lib/server/db/organization/analysis.schema.ts` | `5e83b3984a062030bd6d005caaefdb271a93ac58d1c6192eeee9816c9786cd30` |
| `src/lib/server/db/organization/conversation-embeds.schema.spec.ts` | `978250c4e6eaf11b2af650760a5d13ce0d30423f345c8285f3561b1eb5b845e8` |
| `src/lib/server/db/organization/conversation-embeds.schema.ts` | `8a62c7d281f643c3f26b59325a3a3ee79195cf7740ac885823dcd1e4dc042801` |
| `src/lib/server/db/organization/conversation-reports.schema.ts` | `6ac21a51c64b30517553915e90fe721bb9a6de870268f8a91be68ae89364638a` |
| `src/lib/server/db/organization/events.schema.ts` | `12e56eb3806c53addbd207b4816c3a1a22d9be8a8046680dbdb3fff1aa9ce254` |
| `src/lib/server/db/organization/schema.ts` | `4f3597e152f4e29f3c1d45498a791e16d17f94648daa12f3a7a69bd3b8f0378c` |
| `src/lib/server/organization-authorization.ts` | `3c9c6cd76080c35bcee5028caaf6cfe5f669bc290ca641793301a8f89ab2c673` |
| `src/lib/server/organization-events.spec.ts` | `3ae0ef4bab5075f6f414d2755fbb136be4289590509a0a929c05b67c42fcb031` |
| `src/lib/server/organization-events.ts` | `e4b8f9d09267da6a0e65565d8a022263f4037d9cc4d0c4e858d8ffb77e93b324` |
| `src/lib/server/organization-navigation.ts` | `0b627f9483e5d6fac76ec6b32c1f587fee66b5cd43b4da20d17e744694f71684` |
| `src/lib/server/repositories/ambassadors.ts` | `7b019e28d55524555d18fb083428dcd7ebf294186def27994dd5ebe80ed97cb6` |
| `src/lib/server/repositories/conversation-embeds.spec.ts` | `5c7d6e4d8b65ca1b6d7522eb557933bab782219cb1fb5982ce78b0f67a370b40` |
| `src/lib/server/repositories/conversation-embeds.ts` | `f8618f824c7bce7d3a7723dbeedf9b42c5cd4610c95ece054ba80f22eef7f6d3` |
| `src/lib/server/repositories/organizations.ts` | `d958e31891c4c8986a45bf8651836d75605d2d950d3c28f7ecc24ad948b78e9c` |
| `src/lib/server/repositories/participant-conversation-embeds.ts` | `7f5b670a3e74aa82f9aa866a58780ce48398a94d61f4feba739d99b873955015` |
| `src/routes/(account)/+layout.server.ts` | `0d2e169f7d12b9db64530ef0d54240d0aa544cdc16eade31b126c8de907c7a9f` |
| `src/routes/(account)/account/+page.server.ts` | `367cdbc06813864dac60387e2fe47691ae812bce0e8ffa16a9de7fd686920332` |
| `src/routes/(account)/account/+page.svelte` | `04edccfc1a659065e1ac3434f6a7f73eedad80376e86cd14bf21988c719bfdd4` |
| `src/routes/(auth)/+layout.server.ts` | `e31b32f3ab12012a98545c3d461891cbffed708084155bc5c1e29eadd7601e8f` |
| `src/routes/(org)/o/[organizationSlug]/admin/+page.server.ts` | `5351cf48a3ef48def97e62448a180381167c8133fa289fb1499233486aa2a6d2` |
| `src/routes/(org)/o/[organizationSlug]/admin/+page.svelte` | `b08dfd8dc30925ced4966b7a4cbe6ea07447dd40e5448aadab4f95cc26b9356d` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/+page.server.ts` | `a268390aa657b31e4c5472586ed63d7cf51a1e78190562ef39bd75d6bc74beb6` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/+page.svelte` | `6c61112f9b1c893e42dff3579ee7cc26e4a4d64d63cffa02cb318b581623f4e7` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/+layout.server.ts` | `bb370b00b99e7bdf73aaf20f176fd44f66f5629be6f53d5ecf3c8fdaa9223f71` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution/+page.server.ts` | `880d3229d8c6eb2148446ace4a0d13cb7c0ec6664be0ed24da6554751a66bcb2` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution/+page.svelte` | `e5c487099095eda1bb609d77544f417c5092a2a36d9114c5e2ed16e2f8d14e23` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution/page.server.spec.ts` | `c6ccde4e23c33dba7c283dbab75c7ee7614316f465d32b81a8c104500de0d11a` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/+page.svelte` | `2e101cf9981b288063a8185b99a33b61f12cea17ec6b523fe7c33e1f1bd2759e` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/[statementId]/+page.svelte` | `7e4a32b2c4f938bf5b7d4e9d4aa09cb9bd4bf174ec1bb255eb18462ecbd4126b` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/new/+page.server.ts` | `af24455d46f76b15d2056b1795298f49697aea87424fcd7b7a2387262d31f988` |
| `src/routes/(org)/o/[organizationSlug]/admin/members/+page.server.ts` | `64b0714c6ffc71a3202ef3976c572604f613a9f80fc0d5f56e1d686efd776391` |
| `src/routes/(org)/o/[organizationSlug]/admin/members/+page.svelte` | `75f71f69a0c5b650e4b0266770c435993a1de42ed583f7c3f9f79ebee2baac03` |
| `src/routes/(org)/o/[organizationSlug]/admin/settings/embeds/+page.server.ts` | `96a4fd959b6d255498c0120d51666f35fbe083a28d3496332ec9b1748d79db28` |
| `src/routes/(org)/o/[organizationSlug]/admin/settings/embeds/+page.svelte` | `0f5de6a74d1dcfc9d30c1d0f762e51e074255f972873fa19a496dcf4b74d5c46` |
| `src/routes/(org)/o/[organizationSlug]/admin/settings/embeds/page.server.spec.ts` | `f704325104cbd993592eb00c3dfd8de8ac2a957709564af09fff9f506097ee39` |
| `drizzle/organization/0022_tired_rocket_raccoon.sql` | `7d0edacf41da176edbf1d2cc4c685bb3b86681594f6da54eb33f3364da7dec12` |
| `drizzle/organization/meta/0022_snapshot.json` | `d630f5fa00b0424f3bd3fc98f0c89ac25dc43756d6b72bfb620fc82534a47e65` |
| `src/lib/embed/placement-origins.spec.ts` | `1ca9aabbcef0967a668ec8b4a3014776109c61bb4c94a1b4c26dc23826a94694` |
| `src/lib/embed/placement-origins.ts` | `7cbcd3ca51369d86619610155a15914952cbc35fdfae2875bb92d910b588e6eb` |
| `src/lib/opinion-terminology.spec.ts` | `ad310d1638dedf562b1821907159f97f196e3d6b76a22a82b1bceea54e305de8` |
| `src/lib/organization-invitation-presentation.ts` | `43eebb26487e9a1661cdb6c79b11f2f658411369dae3c81ad5c6a412f667dc8f` |
| `src/lib/organization-invitation.spec.ts` | `832151fca8c6ecfbcdcbcd13c2a5679691d4aa1ebbf072b396f60f560204054b` |
| `src/lib/organization-invitation.ts` | `fa237cfaa26327d5eaa7b0a87fc9e493ec20b31e2ee2957a0bf43a84b9c3d9f1` |
| `src/lib/server/account-organization-discovery.spec.ts` | `2719d91d02cbe0ff91a72edee96f2e19bef7e26acb61de4186a760ec1f626285` |
| `src/lib/server/account-organization-discovery.ts` | `bc930755be5b9c5a149cfba590dad026bbc53649b29c9bc70cb89eb6192037e6` |
| `src/lib/server/auth-invitation-wiring.spec.ts` | `fde30115e604b9116347c49090bacda54f8d247e96ed2eaddf099f7d17ac09dc` |
| `src/lib/server/auth-organization-invitation-access.spec.ts` | `0eafae30565f020c9af2fb3dd8d0572f8e8217ab60722ea56f5ba63256c4d14b` |
| `src/lib/server/auth-organization-invitation-access.ts` | `e668493cc96178b05cdf3743901a06a650b63945c1fd22b048287f67f7a5ac93` |
| `src/lib/server/auth-organization-invitation-audit.spec.ts` | `9079cb94d0ea3ac6d2b4bb42f760dd7197c3d7412451e86a4cf0c927c26ecc3c` |
| `src/lib/server/auth-organization-invitation-audit.ts` | `e0ef30b63ae3c6c6610800998aa384068fbdaae0c375035c1a96a828afa39c85` |
| `src/lib/server/authorization-localization.spec.ts` | `fcda4c9b2a94d80e86f76751eb5993869e21054915550079ac1c1e99f646293a` |
| `src/lib/server/db/organization/analysis-card-output.schema.ts` | `b5c82852af8ad15ff17287f25e40354b201a32dc889283bbdbb48ce96e6e5e01` |
| `src/lib/server/organization-workspace-overview.spec.ts` | `7ea86d278b85190b41585c8fd1296218e8b2af76c023fc8e3fbafb6ed965c630` |
| `src/lib/server/organization-workspace-overview.ts` | `a902667fe2759b95c938972c5599d78dfca67ffe61355806b76614b3cfb8ef36` |
| `src/lib/server/repositories/organization-invitations.spec.ts` | `03d5d3f005f6d2116b10078643eb6fd8b797431009d4c726bf085a2de823f8bd` |
| `src/lib/server/repositories/organization-invitations.ts` | `6fc5dd172cbc9b15cfdbad0cb09aea2597a0647a23aa8c621b85cebfa9947dae` |
| `src/lib/server/repositories/organizations-discovery.spec.ts` | `117e2b2419dfe54a33732f7f40bfb0d083a8160c0e47c9f69f202e18cd17d6c4` |
| `src/lib/server/repositories/organizations-statement-metadata.spec.ts` | `97c5aee4990d79e1ab911fafb94cd162bda6cc301bdcc276f37221a63c83b409` |
| `src/lib/server/repositories/participant-conversation-embeds-mode.spec.ts` | `6ae71031fa1d0fd57b43ac4d1c8e7efa7f52fce820a526ca71ee15fe21ba2ec2` |
| `src/routes/(account)/account/discovery.svelte.spec.ts` | `cd510c7a462aade8a4fe5dbb8b014d506f9beb8afbc8e5c9341c6e9111c0d8e9` |
| `src/routes/(account)/account/page.server.spec.ts` | `4bf3c51812841ebc7d7c1eb3813808d4782d72f27cba56de250b87705bbdad3b` |
| `src/routes/(account)/layout.server.spec.ts` | `8e20b120129f0d2dcdb45c837f5a66f6782928ad2c1008ad965384bf6005554b` |
| `src/routes/(auth)/auth-continuity.server.spec.ts` | `f388653f6fba2c20fd4854e62bb2424ce6cd8b5d2955574f43a94bd0977799c5` |
| `src/routes/(auth)/layout.server.spec.ts` | `d402c44a21ed918fdc5d1537876a6aeff51da10187ca6f270ad10b2d33f15b87` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/access/+page.server.ts` | `582f454325af0c6dbabb0e58ca17788e777a7e8d85d0a7c31885a54a02e68a1c` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/access/page.server.spec.ts` | `9e84c9dcc0d0e3da48a798737fb41912dc6e0dbf92229d8903def3abc1b75af1` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/layout.server.spec.ts` | `4cc6d27184cb67ca99cfc3e5c909d06231cb5c6291252dab5174fab892ff3071` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution/legacy-revocation.ssr.spec.ts` | `0982bd7ce8f83c3e4e94cc71a529ff09a686e85aa92d7ed32a9b06c2892c004b` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/creation-permission.svelte.spec.ts` | `596dc6201562261263b4853efc1464bd448d3e082b5225e22cc0db200ffc065d` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/new/page.server.spec.ts` | `4e190f50f448d1e259762f561b3639fba2e0d61c5604219496f1a672ae01b80c` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/opinion-terminology.svelte.spec.ts` | `36c9aca52dbc7cecd24749ae37b76ce81377fb8aae3da5ee014634c887af5c08` |
| `src/routes/(org)/o/[organizationSlug]/admin/discovery.server.spec.ts` | `297b0c64f2c0401776452b7b9df332cdd702d09e2f7c7282be5cb899d54ff4e8` |
| `src/routes/(org)/o/[organizationSlug]/admin/discovery.spec-fixtures.ts` | `3f6dd592b55b6b531c7f0920c3c9b5ba46819e9ae555ca40e8517f75baf67969` |
| `src/routes/(org)/o/[organizationSlug]/admin/discovery.svelte.spec.ts` | `5480365acc469e3c6dab6a137e434a055c3c2161118ab6bc9435a21ddd7fcab9` |
| `src/routes/(org)/o/[organizationSlug]/admin/members/invitations-panel.spec.ts` | `0d8bab0fab0f28777509eccc63d655753cc0a212f2f11d530527ef6e046e3f94` |
| `src/routes/(org)/o/[organizationSlug]/admin/members/invitations-panel.svelte` | `174568c8a5b921c36b0a545beb544dbae5e5c28228ccd9254e07ae0534ef4543` |
| `src/routes/(org)/o/[organizationSlug]/admin/members/invitations-panel.svelte.spec.ts` | `89c37495a24dc849fb71f8ba907afa82eb056a9ec60526ca1e677f775dddfe03` |
| `src/routes/(org)/o/[organizationSlug]/admin/members/invitations.remote.spec.ts` | `3581556205b24efb50ca4ad7d0a3f7a90660c1a86caacb7d67ff3a7e6744c1be` |
| `src/routes/(org)/o/[organizationSlug]/admin/members/invitations.remote.ts` | `b2f145f98cca9302401ebd8fe1ebafdf6afeeeff2656143524faf139eb57bb7c` |
| `src/routes/(org)/o/[organizationSlug]/admin/members/members-loader.spec.ts` | `3a1ee2e074ef1fb7e8ca3d37ff2e4bd0f875052254c75e8099ee07f87beba33d` |
| `src/routes/(org)/o/[organizationSlug]/admin/members/members-page.svelte.spec.ts` | `bde5b882ebb44d515ed0b4dcd79d0ce54f725b5388dbf536d1ae90f8f2c9e63a` |
| `src/routes/(org)/o/[organizationSlug]/admin/sidebar-discovery.spec-fixture.svelte` | `32b0c1e449f0a539c6560638d40013da3f0f7e75c2f1d2ccd075a9a04e7f851e` |

No Root source/index/runtime operations were performed; only this assigned Root report was updated. Prior deviations remain OPEN, no full privacy-clean claim, and saved-auth/browser byte equality remains NOT ESTABLISHED. No SQL/migration/deploy/commit or lifecycle 11/21 activation.
