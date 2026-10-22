# Independent verification: source-only 16/17/22 and frozen 0022 support

## Final verdict: CODEVERIFIEDWITHRECORDEDPROCESSDEVIATIONSANDHISTORICALTESTCONCERN

The bounded, user-approved source-only 146-path bundle is code-verified with recorded process deviations and the unresolved historical HTTP reliability concern. The independent DDL verifier reports STATIC_SOURCE_MATCH. Fresh official locale compilation and the ordinary Node build both passed once against byte-identical, explicitly captured final-146 inputs. No source fix or copy change was needed. Earlier provisional gaps and awaiting-result statements below are retained as review history and are superseded by the final acceptance section. This verdict is not full ticket closure, PostgreSQL/migration/runtime certification, stable-cause-fixed certification, privacy-clean approval or release authorization. The historical raw-index-byte chain remains unproven; historical staged-entry equality is resolved and no staging change is inferred.

## Independently executed gates

| Gate | Selected files | Result | Exit |
| --- | ---: | --- | ---: |
| server | 35 | Test Files  35 passed (35); Tests  667 passed | 14 skipped (681) | 0 |
| client | 6 | Test Files  6 passed (6); Tests  57 passed (57) | 0 |
| whole | whole ordinary suite | Test Files  142 passed | 16 skipped (158); Tests  1205 passed | 84 skipped (1289) | 0 |

Server selectors are the actual deduplicated union of eight owning paths and 27 prior server paths: 35 files. Managed Chromium selectors are the five prior paths plus the discovery owner-navigation path: six files. Selectors and captured results are private under `/tmp/juno-independent-1622.xUH6Np`. Tests used the existing pinned wrappers and Node 24.22.0, pnpm through the existing Corepack installation, network-disabled Corepack and a fresh benign environment allowlist. No opt-in database/integration flags were supplied. No package installation, typecheck, rebuild, migration, SQL execution, app-server operation, saved authentication operation or dev-cli/browser operation was performed. Chromium was launched only by the existing managed component-test project.

The ordinary whole suite was executed exactly once, without instrumentation, retry, altered configuration or application/test edits. Its 84 skipped tests were measured, not inferred. The 14 focused skips remained disabled.

## Historical HTTP reliability concern remains OPEN

The earlier ordinary whole-suite result was 1202 passing, three failing and 84 skipped: one obsolete owner-navigation expectation and two retired-route updatePolicy HTTP cases. The owner contract update and subsequent formatting were authorized by the parent. A later instrumented green run did not establish the HTTP failure cause. The restored ordinary author run was green; this independent ordinary run is also green. Neither observation establishes a stable fix or resolves the historical HTTP concern. No cause-fixed, retry-until-green, stable-suite or release-readiness claim is made.

## Independently measured integrity

- `candidate_full_capture_unchanged`: `True`.
- `candidate_count`: `146`.
- `protected112_mismatches`: `0`.
- `root_index_unchanged`: `True`.
- `root_head_unchanged`: `True`.
- `root_branch_unchanged`: `True`.
- `root_captured_source_unchanged`: `True`.
- `root_shared9_author_equal`: `True`.

- Candidate HEAD: `b865449219fe04c546650c62bf36c90fb40041e2`.
- Candidate branch: `finish/ticket-01-access-guard`.
- Candidate index SHA-256 before and after: `84c332a8f8208350d45d781e573ae3cf6165039435378dc67cc4f948a642d758`.
- Root index SHA-256 before and after: `8cd4295e64e1616d2aa3704b489072c53fa8dc671bb7f86775b69f654f8ee9a6`.
- The current 146-path status set equals the prior 115-path set union the approved 33-path set, with two overlaps. The three exceptions are the sidebar, settings pattern and discovery owner-navigation test. All 112 nonexception prior paths match the independent prior-115 manifest.
- Every current candidate dirty-file hash matches the final ordinary author capture for corresponding paths. The author capture also contains clean paths; the complete current dirty set is bound separately below.
- The apparent author/reviewer index discrepancy is RESOLVED as a serialization mismatch, not a staged-entry change. The author capture is newline-delimited staged-entry serialization, not raw binary index bytes. All 998 current candidate staged entries serialize byte-exactly to that archive; the current candidate cached diff is empty. Raw historical index-byte equality was never established by that archive. This review’s own initial/final raw candidate index bytes remain identical. See the bounded follow-up below.

## Finite source and metadata checks

- All nine shared Root schema/migration files match the author freeze. All nine candidate counterparts match Root exactly. In particular whole 0022 SQL, snapshot and journal remain byte-identical; nothing was applied, regenerated, split, renumbered or reformatted.
- Journal has 23 entries; its first 22 entries equal the committed predecessor journal. Snapshot predecessor matches 0021. These are source/metadata checks, not migration certification.
- Sidebar compared with the private author preimage has exactly three deletion regions, ten deleted lines and zero additions. All other preimage bytes in that comparison are unchanged. The independent pass did not fully classify every preserved destination/permission semantic.
- The new distribution domain has six locales, 20 shared message IDs per locale, no empty values, and exactly one new domain pattern occurrence in settings. Complete translation quality, placeholder closure and all old pattern preservation were not independently certified.
- Distribution and retired-route orchestration have no direct organization-database imports. Retired-route call positions show trusted context creation, organization lookup and explicit permission checking before the shared redirect/retirement handler. All 25 current owning HTTP assertions ran in the selected suite. Full independent control-flow validation of all four action mappings remains incomplete.
- Participant/repository imports and call identifiers were inventoried without invoking those repositories against a live database. The origin normalizer delegates to `parseOriginRule`; absence of an inline URL parser is not a defect finding.
- Concrete source scan: analysis request conflict target is organization/conversation; report analysis request conflict target is organization/conversation/report. Neither explicit target names the dropped active-analysis unique index. This scan does not certify runtime uniqueness, concurrency or migration application.
- Existing owning schema-metadata/SQL-AST doubles and SSR tests passed. Passing those tests does not substitute for the requested complete independent DDL matrix and production semantic audit.

## Historical gates and authorization limits

Private captures confirm successful owning tests, prior 27-file server and five-file managed gates, later official locale compile/type gate, owned lint/format/whitespace gates and Node build. They also preserve the original failed whole-suite gate and an earlier failed type gate. This pass did not finish proving every historical gate’s exact final-source binding; no historical failure is erased or predicted green.

The full 16/17/22 tickets, 07–12 actor/report cohort policies, 11/21 lifecycle choices, v1-loader work, runtime data, PG/SQL execution, migration safety, backfills, provider/worker/job execution, analysis, release and deployment remain UNVERIFIED and unauthorized. No assertion of physical transaction rollback beyond proven logical ownership is made.

## Privacy and process deviations remain OPEN

All prior recorded deviations, including the latest fixer’s accidental private test excerpt, remain OPEN. No privacy-clean claim is made. This review also accidentally surfaced a JSON-shaped aggregate test-result block in a tool preview, contrary to the requested output shape. It contained aggregate counts, gate names and durations, not source/test text or identities. That deviation is recorded rather than excused. An early metadata structure preview was oversized; no source/document/test excerpts were intentionally printed. Broad temporary-directory name discovery was used to locate private proof captures; unrelated runtime/auth contents were not inspected.

Every shell invocation redirected substantive stdout/stderr to private files before execution; the initial private-directory creation returned only its technical path. Helpers and captures were created under umask 077 outside candidate. Root writes are restricted to this assigned report. Candidate files, tests, configuration and index were not edited. Root authentication/browser byte equality was not established and no retrospective inspection was attempted. Shared runtime PID/port were not operated.

## Shared Root freeze bindings

| Technical path | Frozen/current SHA-256 |
| --- | --- |
| `drizzle/organization/0022_tired_rocket_raccoon.sql` | `7d0edacf41da176edbf1d2cc4c685bb3b86681594f6da54eb33f3364da7dec12` |
| `drizzle/organization/meta/0022_snapshot.json` | `d630f5fa00b0424f3bd3fc98f0c89ac25dc43756d6b72bfb620fc82534a47e65` |
| `drizzle/organization/meta/_journal.json` | `9089897a0367356232b665ef06e2732c357e341881ec946bb99ca577d40f0ce4` |
| `src/lib/server/db/organization/analysis-card-output.schema.ts` | `b5c82852af8ad15ff17287f25e40354b201a32dc889283bbdbb48ce96e6e5e01` |
| `src/lib/server/db/organization/analysis.schema.ts` | `5e83b3984a062030bd6d005caaefdb271a93ac58d1c6192eeee9816c9786cd30` |
| `src/lib/server/db/organization/conversation-embeds.schema.ts` | `8a62c7d281f643c3f26b59325a3a3ee79195cf7740ac885823dcd1e4dc042801` |
| `src/lib/server/db/organization/conversation-reports.schema.ts` | `6ac21a51c64b30517553915e90fe721bb9a6de870268f8a91be68ae89364638a` |
| `src/lib/server/db/organization/events.schema.ts` | `12e56eb3806c53addbd207b4816c3a1a22d9be8a8046680dbdb3fff1aa9ce254` |
| `src/lib/server/db/organization/schema.ts` | `4f3597e152f4e29f3c1d45498a791e16d17f94648daa12f3a7a69bd3b8f0378c` |

## Bounded follow-up: no tests or source recapture

This follow-up performed only static analysis of approved files and existing private proof captures, plus read-only index-entry queries. No test, whole suite, typecheck, build, migration, SQL execution, dependency operation, application server or authentication/browser operation was rerun. The original 146-path before/after proof remains the binding; it was not replaced with a new source capture. Only this assigned Root report was changed by the reviewer. Parent working-plan edits are outside this reviewer’s ownership.

### Index discrepancy: resolved precisely

- Author capture: `/tmp/juno-retired-diag.xihl3S/index.final.normal`, identical to that directory’s `index.before` and `index.after`; SHA-256 `2a1c26f812e92513e8000a44f5671e966544f308dfaaea13441e6bb13810d0e6`.
- This is 998 newline-delimited staged-entry records, **not** a Git binary index. The archive exactly equals current candidate `git ls-files --stage` serialization, including paths, modes, object IDs and stages. No staged-entry difference is present.
- Candidate binary index is `/Users/beowulf/code/demdis/juno/.git/worktrees/candidate/index`, SHA-256 `84c332a8f8208350d45d781e573ae3cf6165039435378dc67cc4f948a642d758`; this matches this review’s initial/final raw-index proof.
- Root binary index is the separate `/Users/beowulf/code/demdis/juno/.git/index`. Root staged serialization is not the candidate serialization; the two worktrees must not be conflated.
- Current candidate cached path count: **0**. The archive establishes historical staged-entry equality, not historical raw-index-byte equality. No metadata-only mutation hypothesis or owner-action hypothesis is needed or asserted.
- An initial attempt to parse the staged-entry archive as a binary index failed read-only. No index was rewritten, repaired, reset or restored. Subsequent format identification resolved the error.

### Additional independent semantic observations

- `normalizePlacementOrigins` rejects a missing/empty array and nonstring candidates, normalizes through `parseOriginRule`, and requires the parsed rule to be exact and HTTPS. Its DNS-label/length guards are present. Complete independent classification of the raw-input regular-expression exclusions remains a finite gap; no regex behavior was executed in this follow-up.
- `createPlacement` independently requires conversation permission, rejects a host, requires a source, sets conversation authorization mode and writes host null. `validateReferences` looks up conversation, optional host and source under organization/conversation scoping and requires active source for the new-mode path.
- `updatePlacement` independently authorizes and loads canonical placement state. A conversation-mode host is rejected. Legacy host/origin edits are rejected; activation requires editable source/origins. Disabling and security/locator rotation remain distinct methods, each with its own authorization and canonical placement lookup. Durable writes and typed event creation occur within the owning repository transaction callback; physical rollback behavior is not certified.
- Participant resolution branches on canonical placement mode: nonlegacy unsupported modes are rejected; conversation mode requires a source and forbids a host, normalizes stored origins, validates canonical conversation/source state and enforces the computed origin-policy match before returning authority. Existing participant credential/identity methods were not executed.
- All four retired-route actions alias the same retirement handler. That handler awaits `requireOrganizationUpdate` before HTTP 410. GET calls the same authorization helper before redirect. The helper creates request-bound context, resolves the organization and explicitly requires permission; it does not rely on layout authorization.
- Distribution mutations supply organization/conversation IDs from resolved trusted server context, not form fields. Route orchestration delegates mutations to the existing owning repository. No direct organization-database import was introduced in either route.
- The schema export and typed event module contain no new repository/worker imports. These observations do not by themselves complete the requested whole-preimage provenance exclusion review or typed presentation-payload boundary audit.

### Source metadata matrix: independently checked portions

| Support surface | Snapshot/source facts | Independently matched TS counterpart | Remaining limit |
| --- | --- | --- | --- |
| Embed placement | authorization_mode: text, nonnull, legacy default | Type/nullability/default match | Direct SQL column-definition equivalence not separately completed |
| Embed constraints | name check, mode allowlist, conversation source/no-host/origins check | All three SQL-template expressions match snapshot and SQL check text after qualification/whitespace normalization | No PostgreSQL execution |
| Report | name: nullable text; output_card_ids: nonnull jsonb with empty-array default | Both types/nullability match; nullable name has no default; empty JSON-array SQL default independently located | First helper default comparison falsely differed because only one side removed the jsonb cast; this was a helper-normalization issue, not a demonstrated source defect |
| Report constraints | nullable-name and output-card-array checks | Both TS expressions match snapshot and SQL check text | No runtime validation |
| Active analysis uniqueness | organization_id/conversation_id/requested_by_user_id, actor-active unique index | TS index column sequence and full predicate match snapshot | Direct SQL index-predicate equivalence still needs final independent comparison |
| Aggregate columns | organization_id, conversation_id, result_id, flow_card_id: nonnull text; aggregate: nonnull jsonb; no defaults | All five column types/nullability/default absence match snapshot | Direct SQL column-definition equivalence not separately completed |
| Aggregate result FK | organization/conversation/result → analysis_result organization/conversation/id; cascade delete | TS local/target column order and cascade match snapshot | Direct SQL FK comparison and target-table identifier cross-check remain incomplete |
| Aggregate card FK | organization/conversation/flow_card → conversation_flow_card organization/conversation/id; restrict delete | TS local/target column order and restrict match snapshot | Direct SQL FK comparison and target-table identifier cross-check remain incomplete |
| Aggregate version constraint | version/card aggregate check | TS expression matches snapshot and SQL check text | Composite primary-key sequence not independently completed |
| Event allowlist | organization_event event-type check | TS expression matches snapshot and SQL check text | Typed presentation metadata/payload hunk boundary remains incomplete |

Exactly eight changed/new column definitions and seven changed/new check expressions were statically compared. No schema module was imported or executed. The actor index and both new aggregate FK sequences/actions were parsed from TypeScript AST, not inferred merely from Root byte equality. The source-only SQL statement inventory covers five changed/new tables; no SQL was run.

Journal 23-entry/22-entry-prefix and 0021 predecessor checks, whole frozen artifact equality, and the concrete existing ON CONFLICT target scan remain as recorded above.

### Additional historical binding facts

- `types-after-compile.log` contains the actual **0 errors / 4 warnings** result. `phase-results.json` records exit 0 for that gate and official locale compile. The earlier `check.log` has **28 errors / 4 warnings**, and its failed historical exit remains recorded rather than overwritten.
- `remaining-gate-results.json` records prior server **541 passing / 27 files**, managed **39 passing / five files**, and exit 0 for owned lint, format, whitespace and Node build. The Node build capture contains actual build-success markers. It also records the original whole-suite **1202 passing / three failing / 84 skipped** result.
- `after-approved-owner-manifest.json` and `final-path-manifest.json` each intersect the current dirty set at 112 paths; only the discovery owner-navigation test differs. This supports production-source preservation across that later test-only exception for the covered paths. These are not complete 146-path build manifests.
- `extracted-manifest.json` covers 33 paths; current mismatches are the explicitly authorized sidebar and settings-pattern exceptions. The frozen author source copy differs at settings, sidebar and typed event module; it must not be misrepresented as a final-build manifest.
- The retired HTTP test file is byte-exact to the private pre-instrumentation capture. Its assertions were not corrected, skipped, instrumented or reordered by this review. The shared suite already executed all 25 cases successfully.
- Discovery lexical assertion count is unchanged at 11; the private source-level test declaration count is unchanged at 12, while the executed discovery target has 18 cases. Lexical counts are not substituted for runtime case counts. Complete independent owner-positive/assigned-negative/other-17-case preimage classification remains incomplete.

### Exact remaining finite review gaps

The bounded follow-up resolves the index discrepancy and substantially extends static semantic/matrix checks, but does **not** justify changing the verdict to CODEVERIFIED. Remaining work is strictly: raw origin exclusion regex classification; full participant preimage provenance-only comparison; complete sidebar legacy-destination classification; finalized UI/error/accessibility locale closure and old settings-pattern preservation; typed presentation payload and minimal schema-hunk boundary audit; direct SQL column/default/nullability, actor-index predicate, aggregate FK target identifiers and composite-primary-key equivalence; complete discovery owner-only semantic diff classification; and final historical locale-catalog-audit/final-production-build binding proof for the paths not covered by the existing 112/33 captures.

No genuine production/staging defect was established. These are incomplete-review limits, not product-runtime bug findings. Historical HTTP reliability and all prior process deviations remain OPEN. No new test execution or runtime authorization was inferred from this follow-up.

## Final assigned non-DDL follow-up

This section supersedes the earlier remaining-gap list for provenance, discovery and catalog/config preservation. Direct DDL comparison is now separately assigned to `docs/reviews/2026-10-17/working/verify-16-17-22-ddl-source-matrix.md`. That independent result was not received or assumed. **AWAITING_SEPARATE_DDL_REPORT.** No DDL comparison was repeated in this final follow-up.

### Participant full-preimage classification: COMPLETE

The candidate tracked source at `b865449219fe04c546650c62bf36c90fb40041e2` is the valid pre-bundle baseline for `src/lib/server/repositories/participant-conversation-embeds.ts`. The entire diff has five hunks, classified as follows:

| Original/current technical line range | Classification |
| --- | --- |
| original 8, insertion at current 9 | Single `normalizePlacementOrigins` import from `$lib/embed/placement-origins` |
| insertion after original 145, current 147–159 | Derive standalone conversation mode from canonical placement; reject unsupported mode; require source/no host; normalize stored placement origins |
| original 203, current 217 | Organization policy requirement remains mandatory for legacy mode, not standalone mode |
| original 210–213, current 224–233 | Derive standalone effective policy from canonical normalized placement origins; retain legacy organization/placement policy intersection |
| insertion after original 239, current 260 | Return canonical authorization-mode metadata |

All 21 named/nested functions remain present. Exactly `resolve` has a semantic change; all other 20 named/nested function source slices are byte-exact. After removing the single added import and replacing the canonical `resolve` declaration in both versions with the same comparison marker, every other top-level statement is byte-exact. This is a full-file hunk proof, not a selected-function sample. Host identity, resume credential issuance/redemption/revocation, canonical participant resolution, participant creation, HMAC digester and supporting functions are unchanged. No provenance/receipt/replay import, reader or Root canonical-provenance work was copied. No additional out-of-scope participant hunk was found.

The existing tenant/source/origin/mode guard observations remain as recorded above. No new SQL or repository execution was used to obtain this proof.

### Discovery owner-only semantic diff: COMPLETE

The old-115 private preimage is `/tmp/juno-embed-bundle.3XvX9H/discovery-before-owner-exception.ts`. TypeScript AST comparison finds exactly one changed lexical test call: ordinal 11, the owner-navigation case. The owner change is exactly removal of one two-element positive navigation row for the retired iframe destination and addition of one explicit negative presence assertion for that same retired navigation entry. Reducing the old owner AST by that row and the new owner AST by that assertion produces identical ASTs.

Every AST node outside that owner test is identical, including assigned-member negative coverage, fixtures and the other cases. Formatting/trivia and trailing-comma metadata are ignored by this structural comparison, so approved formatting is not mistaken for semantic weakening. The executed discovery target remains 18 passing cases; lexical AST/test-declaration counts are not represented as expanded runtime counts. The existing 25-case retired HTTP spec remains byte-exact to the private pre-instrumentation capture. No harness, retry, order, skip or configuration changes were made.

### Localization/catalog/config preservation: independently completed portions

- All six distribution catalogs are byte-exact both to their frozen Root copies and to the current corresponding Root catalogs. Each has the same 20 nonempty message IDs, identical placeholder sets, zero new-ID collisions outside the focused domain, and zero old Slovak opinion-stem occurrences.
- All 42 catalog paths contained in the old-115 manifest retain their exact hashes. Thus their values, including prior terminology and statement-status changes, are not rewritten by this bundle. This supplements the already established 112 protected-path proof.
- The exact old-115 settings preimage was reconstructed privately by removing only the added distribution pattern. Its SHA-256 is `2f188db86962346637b752fce0b1aa3926151f44596871228993a3547a6de463`, exactly matching the independent old-115 manifest. It has 31 locale patterns; current settings have 32. The only semantic change is `./messages/conversation/admin-distribution/{locale}.json`; all old patterns and options are preserved, including the statement-status domain.
- Parsing actual Svelte markup, rather than matching text across script/class attributes, finds zero untranslated alphabetic text nodes in either the distribution or retired settings page. All referenced message IDs exist. Dynamic title/name fields remain organization-authored content; no such values were moved into platform catalogs.
- Distribution accessibility/search attributes use dynamic expressions. The one static placeholder is exclusively a domain-list syntax example and contains no translatable standalone word; it is not a hardcoded English accessibility label. Retired-route title/description use messages.
- Native-language wording quality remains unverified; byte/parity closure is not native linguistic QA.

**Finite localization gap still OPEN:** independent error-message closure was not completed. The static checker identifies five distinct route validation texts and two newly introduced repository validation texts. It recognizes some UI translations but cannot presently establish mapping for two route texts and one new repository text. Its extraction is incomplete for indirect/grouped mapping shapes; this is not sufficient evidence that the application is defective. No raw validation text is reproduced here. Before claiming localization/code-review completion, inspect the existing distribution error-localization mapping for those unmatched paths or prove that the extraction omitted their actual mapping. Do not label this an application bug solely from the checker’s incomplete model.

### Historical build/catalog binding disposition: precise limitation

Actual historical gate records remain as previously documented: official locale compile exit 0; subsequent type check 0 errors/4 warnings and exit 0; owned lint/format/whitespace and Node build exit 0; the original failed whole gate and later ordinary green author/reviewer gates remain in chronological order. No historical run was rerun or predicted.

The independent final static catalog/config checks above bind directly to the same source already covered by the preserved 146-path proof. They are not a claimed rerun of the official locale-compile gate. Earlier checker collision counts that counted locale repetitions do not override the directly measured zero cross-domain new-ID collisions.

**Finite historical gate-binding limitation:** neither `after-approved-owner-manifest.json` nor `final-path-manifest.json` is a contemporaneous complete 146-path manifest for Node build or official locale compilation. Each covers 112 current dirty paths, with only the authorized discovery test differing. `extracted-manifest.json` covers 33 approved paths but differs at the authorized sidebar/settings exceptions. Frozen Root source is also not a final-gate manifest. Therefore these captures support the documented preserved-source/test-only trajectory for their covered paths, but do not independently prove a complete final-146 cryptographic source binding for the historical Node build/official locale compilation. The actual successful exits are verified; complete historical input binding remains a limitation. No raw capture inspected in this pass supplies the missing complete per-gate input manifest. The current ordinary whole-suite pass supports current code, not replacement build/compiler certification.

The earlier wrong-module-path diagnostic remains a diagnostic failure, not proof of an application/control-class defect. Historical chronology remains: original whole 1202/3/84 (one obsolete owner-navigation expectation, two HTTP cases); diagnostic/instrumented runs; restored targeted 43 passing; author ordinary whole 1205/84; reviewer ordinary whole 1205/84. The two original HTTP failures remain causally UNRESOLVED. No stable-fixed claim is made.

### Final disposition of this assignment

Provenance/full participant preimage classification, exact owner-only discovery semantic diff, old catalog/settings preservation and six-locale structural/catalog closure are complete. Remaining reviewer-owned work is only the error-localization mapping closure described above; the historical Node-build/official-compile final-input binding is an explicit evidence limitation, not a product-runtime defect. The separate DDL report remains awaited and is not predicted. Accordingly this reviewer does **not** yet assert CODE_REVIEW_PORTION_COMPLETE or whole-bundle CODEVERIFIED.

No tests, gates, builds, types, source-integrity recaptures, SQL, migration, runtime, browser/auth, index or deployment operations were performed in this final follow-up. The original full 146 before/after integrity evidence and resolved 998-entry index-serialization proof are retained unchanged. Only this assigned Root report was edited. All previously recorded process/privacy deviations and the historical HTTP concern remain OPEN; no privacy-clean, full-ticket, 07–12, 11/21, migration-runtime or release approval is implied.

## Final three-path error-localization closure: COMPLETE

The three flagged items are two technical validation codes, not English prose. All three are expected HTTP-400 validation failures which flow into the existing localized invalid-placement fallback. They are neither presumed hidden by SvelteKit 500 handling nor emitted as untranslated visible codes.

| Flagged occurrence | Semantic classification and actual value flow | Existing platform message |
| --- | --- | --- |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution/+page.server.ts:94` | Technical `invalid-host` validation enum. `placementInput` rejects a host on the new standalone conversation-placement path. The action catches the owning `ConversationEmbedError`; `actionFailure` at line 30 returns a failed action with status 400 and the technical code in the error field. The page’s conditional message selection falls through to its localized fallback at `+page.svelte:82`; it does not render the technical code. | `conversation_embed_placement_error_invalid` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution/+page.server.ts:96` | Technical `invalid-name` validation enum for invalid placement description/name input. It follows the same expected-error/action-failure path at line 30 and the same localized page fallback at line 82. It is not an English validation sentence and is not displayed verbatim. | `conversation_embed_placement_error_invalid` |
| `src/lib/server/repositories/conversation-embeds.ts:604` | Technical `invalid-host` validation enum independently enforcing the repository’s no-host rule for new conversation placements. When reached from distribution creation, the action catch routes the repository error through the same `actionFailure` line-30 serialization and page line-82 localized fallback. Repository-side enforcement is retained even if the route’s earlier check is bypassed by a trusted server caller; this review makes no claim about unrelated callers. | `conversation_embed_placement_error_invalid` |

The page’s rendering boundary was traced as an actual nested conditional expression, not an inferred exact-string lookup table. Its terminal alternate is a Paraglide message call at line 82, not the raw error field. The same generic invalid-placement message is also used by a specific earlier invalid-origin branch at line 73; that earlier occurrence does not change the terminal fallback for the two unmatched codes. The previous static extractor recognized only explicit equality-to-message branches and therefore wrongly treated absence of an exact code branch as incomplete localization. The fallback resolves that limitation.

The `ConversationEmbedError` path is distinguished from the separate recognized-HttpError branch at route lines 31–32 and from unexpected-error propagation. All three flagged occurrences explicitly construct the expected status-400 error type, and the line-30 branch uses its technical code field. No SvelteKit 500 sanitization assumption is needed to close these paths. No new translation key or copy change is necessary.

Independently checked existing key ownership and closure: `conversation_embed_placement_error_invalid` occurs exactly once per locale under `messages/conversation/embed/{locale}.json` for cs/en/hu/pl/sk/uk; all six values are nonempty, and all placeholder sets match. No catalog value or source file was edited. This is structural/localization-path verification, not native-language wording QA.

**Final assigned-portion disposition:** all reviewer-owned provenance/preimage, discovery owner-only diff, six-locale/catalog/settings preservation and error-localization classification work is complete. No confirmed copy gap remains. **AWAITING_SEPARATE_DDL_REPORT_AND_PARENT_AUTHORIZED_FRESH_GATES.** The separate DDL report has not been read, predicted or polled. No fresh official locale compile or Node build was run by this reviewer.

Historical successful gate exits remain verified with the previously stated historical input-binding limitation. The parent’s proposed future gates do not retroactively prove those old inputs. The original HTTP reliability concern remains OPEN; the review does not claim stable cause-fixed behavior. All previously recorded process/privacy deviations remain OPEN. There is no full-ticket, 07–12, 11/21, migration/runtime, release or privacy-clean approval.

This closure used static inspection only. No tests, builds, gates, SQL, migration, index rewrite, source edits, source-integrity recapture, runtime/auth/browser operations or external services were used. Only this assigned Root report was updated; the original 146-path/112-protected/998-entry integrity proofs remain unchanged.

## Final acceptance: independent DDL result and fresh final-input gates

### Scope and conclusion

**CODEVERIFIEDWITHRECORDEDPROCESSDEVIATIONSANDHISTORICALTESTCONCERN** applies only to the user-approved source-only 16/17/22 bundle, including whole frozen 0022 with minimal TypeScript/event support, the three approved prior-115 exceptions, and the final 146-path manifest. No genuine production source defect or confirmed localization gap remains in this bounded review. This section supersedes earlier provisional source-review gaps and awaiting-result statements; their chronology is intentionally not erased.

### Independent DDL source result integrated, not duplicated

Read and incorporated `docs/reviews/2026-10-17/working/verify-16-17-22-ddl-source-matrix.md`, SHA-256 `d27220af8db5fe22e5d538ce0aeb603e46f79a5ef05aa87e5b46ef533606ccf3`. Its conclusion is **STATIC_SOURCE_MATCH**. The independent verifier completed the remaining direct matrix work; this reviewer did not rerun that comparison, SQL parsing or tests.

Critical accepted source findings include exact composite-FK target identifiers and column order backed by nonpartial, nonexpression unique targets; result cascade/card restrict actions; the four removed/replaced constraints; preserved SQL string-literal, JSON and cast semantics; actor-active uniqueness; schema-only aggregate export; and typed presentation-event support limited to dormant metadata with known optional envelope fields. The predecessor 0021 digest agrees with the Git baseline and frozen Root source. This closes the earlier direct-DDL matrix limitations as a source comparison only. It does not establish executable PostgreSQL compatibility, existing-data migration safety, concurrency or runtime behavior.

### Translation skill finalization

The project translate skill and its `docs/i18n.md` reference were loaded privately. Its final-changes audit was bounded to the approved source/UI changes and the previously completed six-locale/catalog/config proofs: finalized platform UI/error/accessibility text is routed through existing focused messages; the static domain-list example is technical syntax; authored organization content remains content-owned; all six locale/key/placeholder checks and old catalog/settings preservation remain valid. The three flagged technical validation codes are covered by the existing generic localized invalid-placement message, as traced in the preceding closure section. No new keys, catalog changes, network translation, provider action or browser operation was needed or performed. Native-language QA remains outside this source verdict.

### Fresh gates: ordinary official commands, one invocation each

Both commands ran only in the candidate worktree, using the existing pnpm 11.21/Node 24.22.0 pins and existing Corepack cache. The child-process allowlist explicitly included `GIT_OPTIONAL_LOCKS=0`, disabled Corepack network access, and omitted database/provider/auth/integration opt-ins. The Node adapter selection came from the existing official `build:node` script, not persistent configuration. Generated ignored Paraglide/build outputs and ordinary compiler caches were allowed; no generated source was manually edited.

| Fresh gate | Existing official command | Exit | Wall duration | Actual diagnostic summary |
| --- | --- | ---: | ---: | --- |
| Official localization compile | `pnpm run i18n:compile` | 0 | 5.07 s | Compiler success marker; zero warning/error-word occurrences in captured streams |
| Ordinary Node build | `pnpm run build:node` | 0 | 28.44 s | Both Vite phases completed; 7574/7733 transformed modules; reported phase build times 5.23/19.81 s |

The localization script used the existing project/output/declaration arguments and cookie/preferred-language/base-locale strategy, without a custom config. The normal Node build retained its ordinary integrated plugin behavior; it was not a custom verification harness. Node-build stderr contains eight Svelte diagnostic instances: six `state_referenced_locally` and two `non_reactive_update`, reflecting the existing warning categories across build phases, plus one Vite chunk-warning heading. There are no detected fatal/build-failed diagnostic headings, and the actual process exit is 0. These build diagnostic counts are not a new typecheck result. The prior type gate remains the recorded **0 errors / 4 baseline warnings**; lint, formatting and whitespace gates were not rerun or relabeled as fresh.

No test suite, whole suite, typecheck, browser interaction, auth factory, application server, database, worker, queue, provider job, migration or SQL operation was added to these two authorized gates. Neither gate was retried. A failure or unexpected source/index change would have stopped the sequence; none occurred.

### Exact fresh final-146 acceptance binding

Private captures are under `/tmp/juno-independent-1622.xUH6Np`:

- `fresh-before.json`: complete candidate source hashes, full porcelain status, HEAD, branch and both explicit index representations before either gate.
- `fresh-official-i18n-after.json` and `fresh-normal-node-build-after.json`: the same complete capture after each gate.
- All three capture files are byte-identical, SHA-256 `4eebd073d628713ba6f030b19596225c62c7a9a2ce2a9ae823272f8655e44fbd`.
- Their canonical sorted 146-path source-map digest is `266e7ccf50e857a700e90f349441b4c1d9bb04055a3cb6131020467f84bdf39e`; full porcelain digest is `36cc07cca3a01c2a280083e9b8f3fb101bdcca4aa056d4d1f8e478cea81cc7a8`.
- Exactly 146 paths before and after; path set, every file hash, every status byte, HEAD and branch are unchanged. This is the same source map as the earlier independent review, including the 112 protected prior paths. The complete table below therefore also represents the fresh before/after source hashes; no artifact-only 148-path manifest is substituted.
- Candidate binary-index digest before/after both gates: `84c332a8f8208350d45d781e573ae3cf6165039435378dc67cc4f948a642d758`.
- Candidate newline-delimited staged-entry digest before/after both gates: `2a1c26f812e92513e8000a44f5671e966544f308dfaaea13441e6bb13810d0e6`, **998 entries**. Binary bytes and entry serialization were separately archived; they were not confused.
- Root binary-index digest before/after both gates: `8cd4295e64e1616d2aa3704b489072c53fa8dc671bb7f86775b69f654f8ee9a6`.
- Root staged-entry digest before/after both gates: `02c7c798f959cb685f6fdb447431f0af0d8893ba7cc35ca51f9ca2e39fe90a6a`, **995 entries**. Root HEAD/branch also remained unchanged.
- `fresh-root-before.json` and the two corresponding Root after-gate captures bind the nine frozen shared source files. All nine remain exactly equal to the author freeze and candidate copies. Whole 0022 SQL, snapshot and journal were not changed. This report’s subsequent authorized write is not represented as a claim that every Root worktree status remained globally unchanged.
- `fresh-prechecks.json` and the two `fresh-*-invariants.json` captures contain all-true source/status/HEAD/branch/index/shared-freeze checks. `fresh-results.json` records actual exits/counters/durations. `fresh-complete.enum` records both gates and all invariants passing.

The official-compile stdout/stderr hashes are `2d09056f2d7f52083c9713fb03e1f2f5ec416224709574c6df890537e8d16562` / `5c71513b2f71f45eac0b75ce3c7b234becc5292638d221894ccaef77dcccfd5f`; Node-build stdout/stderr hashes are `497d7e5eef332793e312991bc7ab8554f26f4acb42009fc4cea0d84dea11e589` / `4d6bdd349c5c2c949d82d08d8a4b4132d80669b28b6ca91221f669cc18a7116e`. Raw output, sourcemap/build details and warning text remain private. All gate/helper/git stdout and stderr were redirected before execution into private files under umask 077; private helpers were precreated with mode 0600.

These fresh gates **supersede the current acceptance-binding gap**, not the historical evidence. The old official-compile/Node-build exits remain verified; their complete contemporaneous 146-path input binding remains unproven. Fresh final-input proofs do not retroactively prove old inputs.

### Existing independent tests retained without rerun

- Server: **35 files, 667 passed / 14 skipped**.
- Managed component Chromium: **six files, 57 passed**.
- One ordinary, uninstrumented independent whole suite: **1205 passed / 84 skipped**, exit 0, with no retry.

The default-skipped database/opt-in cases remained disabled. No actual PostgreSQL coverage is implied by schema metadata, SQL-AST doubles, mocks, SSR tests or the successful build. Old failed and diagnostic runs remain recorded. The two original HTTP failures still have no established cause; green current tests and fresh builds do not establish stability or a cause-fixed claim.

### Residual limitations and authorization boundary

The historical raw-index-byte chain remains unproven because the author archived staged-entry serialization rather than binary index bytes; staged-entry equality is resolved and no staged mutation is inferred. Binary index bytes **are** proven unchanged for this fresh gate interval. All earlier process/privacy deviations remain OPEN, including prior excerpt/output-shape issues; there is no privacy-clean claim. Saved authentication/browser byte equality was never established, and no retrospective inspection or operation was performed.

This verdict does not close the full 16/17/22 tickets, 07–12 actor/report cohort behavior, 11/21 lifecycle choices, v1-loader work, actual migration/data compatibility, PostgreSQL runtime behavior, production/staging rollout, release, deployment or stable-suite reliability. No SQL/migration was applied in this review slice; this must not be read as claiming Root local 0022 was never applied historically. Production/staging 0.1.20 migration-history context is unchanged by this work; no remote environment was contacted or modified.

Only this assigned Root report was edited. Candidate source, catalogs, configuration, tests and index were not edited. Root source/index/runtime/auth/browser were not operated or rewritten. No commit, staging, deployment or next-work implementation was performed.

## Complete candidate 146-path before/after manifest

Full porcelain status bytes and the complete before/after hash maps are retained privately. The table records every dirty path, original status, and byte-equal before/after hash. No rows were omitted.

| Status | Technical path | Before SHA-256 | After SHA-256 |
| --- | --- | --- | --- |
| `??` | `drizzle/organization/0022_tired_rocket_raccoon.sql` | `7d0edacf41da176edbf1d2cc4c685bb3b86681594f6da54eb33f3364da7dec12` | `7d0edacf41da176edbf1d2cc4c685bb3b86681594f6da54eb33f3364da7dec12` |
| `??` | `drizzle/organization/meta/0022_snapshot.json` | `d630f5fa00b0424f3bd3fc98f0c89ac25dc43756d6b72bfb620fc82534a47e65` | `d630f5fa00b0424f3bd3fc98f0c89ac25dc43756d6b72bfb620fc82534a47e65` |
| ` M` | `drizzle/organization/meta/_journal.json` | `9089897a0367356232b665ef06e2732c357e341881ec946bb99ca577d40f0ce4` | `9089897a0367356232b665ef06e2732c357e341881ec946bb99ca577d40f0ce4` |
| ` M` | `messages/account/cs.json` | `45a0cf59af5541e6a416e6b9d490a9fd194ae451d245022ddc3b4baa8f227488` | `45a0cf59af5541e6a416e6b9d490a9fd194ae451d245022ddc3b4baa8f227488` |
| ` M` | `messages/account/en.json` | `b8f6ecd9fed60eb0169d38c3ebdb7c142a3b22417e21d491274f2813ba0367db` | `b8f6ecd9fed60eb0169d38c3ebdb7c142a3b22417e21d491274f2813ba0367db` |
| ` M` | `messages/account/hu.json` | `19545d4fda17a0a04bbdaced76a3da65b2bf7538bfcdc4512b05ef5e0aaed804` | `19545d4fda17a0a04bbdaced76a3da65b2bf7538bfcdc4512b05ef5e0aaed804` |
| ` M` | `messages/account/pl.json` | `8e37b6384fed3b31bc403385d726d213983df26aa4c43bd460dcf4e0c5283586` | `8e37b6384fed3b31bc403385d726d213983df26aa4c43bd460dcf4e0c5283586` |
| ` M` | `messages/account/sk.json` | `ba5aac07c0c8002d494515fabe9a4d63b72b45bcfe7099eb4fb55849c7a12383` | `ba5aac07c0c8002d494515fabe9a4d63b72b45bcfe7099eb4fb55849c7a12383` |
| ` M` | `messages/account/uk.json` | `b3a25152917466da8808851fceb0993fcfc8b130bac82f5badb224fe263231d4` | `b3a25152917466da8808851fceb0993fcfc8b130bac82f5badb224fe263231d4` |
| `??` | `messages/conversation/admin-distribution/cs.json` | `bc31a8f6d2d7952b279726f4574ecb9b4e31f06f95e718c995e52a03f46b35ba` | `bc31a8f6d2d7952b279726f4574ecb9b4e31f06f95e718c995e52a03f46b35ba` |
| `??` | `messages/conversation/admin-distribution/en.json` | `e5eb041b7945ac6a294e22302a8496a80900cc7f77fbfb1be1b2d749ce6623ad` | `e5eb041b7945ac6a294e22302a8496a80900cc7f77fbfb1be1b2d749ce6623ad` |
| `??` | `messages/conversation/admin-distribution/hu.json` | `9540ac718bb789dd4f1233fbb80cc1c5fe261d0a01104e2b8d2aa005fdbc0a28` | `9540ac718bb789dd4f1233fbb80cc1c5fe261d0a01104e2b8d2aa005fdbc0a28` |
| `??` | `messages/conversation/admin-distribution/pl.json` | `4b535318505faaf51a4a22392f7614333c9290a998c069e59614dd91ccf1227b` | `4b535318505faaf51a4a22392f7614333c9290a998c069e59614dd91ccf1227b` |
| `??` | `messages/conversation/admin-distribution/sk.json` | `93ea81a2e592e6e62fea228cc0bb8335622d0347deabaa916c9e67c37ac3f6d5` | `93ea81a2e592e6e62fea228cc0bb8335622d0347deabaa916c9e67c37ac3f6d5` |
| `??` | `messages/conversation/admin-distribution/uk.json` | `a8cde643e1e291b057a40c238043f473ecb9d830a662760dce828e7b95a2af6c` | `a8cde643e1e291b057a40c238043f473ecb9d830a662760dce828e7b95a2af6c` |
| ` M` | `messages/conversation/admin-flow/sk.json` | `58d5f0a22cef38308832c4f297bf7d57b593384708fa0cf8e4821d12b8a6e29d` | `58d5f0a22cef38308832c4f297bf7d57b593384708fa0cf8e4821d12b8a6e29d` |
| ` M` | `messages/conversation/admin-report-configuration/sk.json` | `4b2993382c224223d53eafabbf12d28085c1b5c9d576fa5534d1d85dac7e98ac` | `4b2993382c224223d53eafabbf12d28085c1b5c9d576fa5534d1d85dac7e98ac` |
| ` M` | `messages/conversation/admin-reports/sk.json` | `78b76e8b321a0e156eda222988b32920039ccfb13b629be1ae9608671117d7c7` | `78b76e8b321a0e156eda222988b32920039ccfb13b629be1ae9608671117d7c7` |
| ` M` | `messages/conversation/admin-settings/sk.json` | `f80c86d080e7b7961369331fd445cffd584800fa0ca6863b1c26e1507e056a0f` | `f80c86d080e7b7961369331fd445cffd584800fa0ca6863b1c26e1507e056a0f` |
| ` M` | `messages/conversation/ambassadors/sk.json` | `8d3a07af73de1f703b76997b49f82027da9ecc681637fb6e3ee4033d817c4e10` | `8d3a07af73de1f703b76997b49f82027da9ecc681637fb6e3ee4033d817c4e10` |
| ` M` | `messages/conversation/clustering/sk.json` | `bb610cc262ea1c22c40e9f494c2c58b3dca1411214daff1bcac71d87ac050007` | `bb610cc262ea1c22c40e9f494c2c58b3dca1411214daff1bcac71d87ac050007` |
| ` M` | `messages/conversation/export-options/sk.json` | `98ae2ba6db8a415d9bbf40a7b80f26dc40a5e8900591c57f93d2ee1ff17864ad` | `98ae2ba6db8a415d9bbf40a7b80f26dc40a5e8900591c57f93d2ee1ff17864ad` |
| ` M` | `messages/conversation/public-report/sk.json` | `af5d93061f9cd1b4dabb0459ef296c71b569f9bf4b35a488b7155f1c211098d8` | `af5d93061f9cd1b4dabb0459ef296c71b569f9bf4b35a488b7155f1c211098d8` |
| ` M` | `messages/conversation/results/sk.json` | `fa81bf83660243140b8d003abe3916e2cd3384f49bb455612af01114b46706ef` | `fa81bf83660243140b8d003abe3916e2cd3384f49bb455612af01114b46706ef` |
| ` M` | `messages/conversation/statements/sk.json` | `6a85f43e93097771ac855da67605c010ae3a4e7094db7cdea1758697e4157e50` | `6a85f43e93097771ac855da67605c010ae3a4e7094db7cdea1758697e4157e50` |
| ` M` | `messages/organization-admin-activity/sk.json` | `17a56df2f10fb9ff06a42a3f125b488544f568c3e86248b60b321ae1919a1db4` | `17a56df2f10fb9ff06a42a3f125b488544f568c3e86248b60b321ae1919a1db4` |
| ` M` | `messages/organization-admin/sk.json` | `4d22534a751f930c35504cae6cd5ae86ab534e668a05fbb0a7d7ef8b5ec3c551` | `4d22534a751f930c35504cae6cd5ae86ab534e668a05fbb0a7d7ef8b5ec3c551` |
| `??` | `messages/organization-authorization/cs.json` | `103c7ed29bc379fe3b62451cdcff55348fbfeae9d612bbc9c6143360000836c9` | `103c7ed29bc379fe3b62451cdcff55348fbfeae9d612bbc9c6143360000836c9` |
| `??` | `messages/organization-authorization/en.json` | `f7c449f9bd2de127bb24ba6443786c508736ddd009cd7410b337b8f58339ccd9` | `f7c449f9bd2de127bb24ba6443786c508736ddd009cd7410b337b8f58339ccd9` |
| `??` | `messages/organization-authorization/hu.json` | `f317d99edd9a481adab010badadf7a63d1f4b4ec8678d6805f8d8c360ea69a8a` | `f317d99edd9a481adab010badadf7a63d1f4b4ec8678d6805f8d8c360ea69a8a` |
| `??` | `messages/organization-authorization/pl.json` | `af46e7b274a535afbe0f1e0916106539b242c006c76b3ce3520a7c3ab5c6917c` | `af46e7b274a535afbe0f1e0916106539b242c006c76b3ce3520a7c3ab5c6917c` |
| `??` | `messages/organization-authorization/sk.json` | `52cd481121c5472f4e1745fde3a26e0b36f3880fa05a6888c3ea009215b02012` | `52cd481121c5472f4e1745fde3a26e0b36f3880fa05a6888c3ea009215b02012` |
| `??` | `messages/organization-authorization/uk.json` | `fff20764dc0b4b374cbedc2e6301e3ff6d2904fb0a65ffd062844de1370a81a8` | `fff20764dc0b4b374cbedc2e6301e3ff6d2904fb0a65ffd062844de1370a81a8` |
| `??` | `messages/organization-invitations/cs.json` | `7d5d87295a13ce1e17965092119a4209da2ec7b001af7672e33f7ee7e537a83b` | `7d5d87295a13ce1e17965092119a4209da2ec7b001af7672e33f7ee7e537a83b` |
| `??` | `messages/organization-invitations/en.json` | `269f1966d30055a0850a23762918cd3cac59f768fbe3d1f2bebcecbe02f30f0f` | `269f1966d30055a0850a23762918cd3cac59f768fbe3d1f2bebcecbe02f30f0f` |
| `??` | `messages/organization-invitations/hu.json` | `884c33f5fd292d61797bc1ab56ef28af54ce512dfb5953dfa2845f78bd37d28e` | `884c33f5fd292d61797bc1ab56ef28af54ce512dfb5953dfa2845f78bd37d28e` |
| `??` | `messages/organization-invitations/pl.json` | `c9fc128d697ba81271c1a0b8a424eeee58d78be07a1725c53805ecda8f79dc23` | `c9fc128d697ba81271c1a0b8a424eeee58d78be07a1725c53805ecda8f79dc23` |
| `??` | `messages/organization-invitations/sk.json` | `e293575ea72a31e371f374899e00957d5520367443108ac98293bf083ad6b25b` | `e293575ea72a31e371f374899e00957d5520367443108ac98293bf083ad6b25b` |
| `??` | `messages/organization-invitations/uk.json` | `7236d37731569d4b58bcf05a5dad5a0521802f26f172a951768354f17ce7b9a5` | `7236d37731569d4b58bcf05a5dad5a0521802f26f172a951768354f17ce7b9a5` |
| `??` | `messages/organization-statement-status/cs.json` | `2b74b146a9fc20cd4555a3601ecdb5d641687a9206c23142e9ec2b5233622c2f` | `2b74b146a9fc20cd4555a3601ecdb5d641687a9206c23142e9ec2b5233622c2f` |
| `??` | `messages/organization-statement-status/en.json` | `b2f6cf5f55753cb9b11472f411d85ce999308240c5e5d26cbfc6a8b4c22ba0d3` | `b2f6cf5f55753cb9b11472f411d85ce999308240c5e5d26cbfc6a8b4c22ba0d3` |
| `??` | `messages/organization-statement-status/hu.json` | `151691de70b617cb0dbca6a57b8f525dd86069bf1a36f4afad713f40e5c93595` | `151691de70b617cb0dbca6a57b8f525dd86069bf1a36f4afad713f40e5c93595` |
| `??` | `messages/organization-statement-status/pl.json` | `4bf5fbe09918ef03bb541294490987cd4331f4c027a03fae9d87289961f2c7b1` | `4bf5fbe09918ef03bb541294490987cd4331f4c027a03fae9d87289961f2c7b1` |
| `??` | `messages/organization-statement-status/sk.json` | `ea827207b6ce574067aaba8ba2dbbe29c0c0a9faf536c2a50b0a9af927b35b3c` | `ea827207b6ce574067aaba8ba2dbbe29c0c0a9faf536c2a50b0a9af927b35b3c` |
| `??` | `messages/organization-statement-status/uk.json` | `a70fc89049ac28ee7818c10c17bd29b73b8c0e840819b966401abe758417d3f4` | `a70fc89049ac28ee7818c10c17bd29b73b8c0e840819b966401abe758417d3f4` |
| `??` | `messages/organization-workspace/cs.json` | `764365e8177daea7b064a15500c83c513dbfec1b739961b5ed13787b70288507` | `764365e8177daea7b064a15500c83c513dbfec1b739961b5ed13787b70288507` |
| `??` | `messages/organization-workspace/en.json` | `0e98b6e568c44d3c0d30e2857b528ec7e2af3d6b413e3189cd84d52833c0f693` | `0e98b6e568c44d3c0d30e2857b528ec7e2af3d6b413e3189cd84d52833c0f693` |
| `??` | `messages/organization-workspace/hu.json` | `7caac43c4becda9ec69bf97871f3ff82a65e69ee90978c6a56447ead07a7b98a` | `7caac43c4becda9ec69bf97871f3ff82a65e69ee90978c6a56447ead07a7b98a` |
| `??` | `messages/organization-workspace/pl.json` | `8c6964e8184712f255feb204eff13e930cb7b7a2a23d3f8ca177703aca8cc4aa` | `8c6964e8184712f255feb204eff13e930cb7b7a2a23d3f8ca177703aca8cc4aa` |
| `??` | `messages/organization-workspace/sk.json` | `f8a2a190af4fd737a91fe42ce000907254c309e4562f7d7d01c3dfa037f61a2c` | `f8a2a190af4fd737a91fe42ce000907254c309e4562f7d7d01c3dfa037f61a2c` |
| `??` | `messages/organization-workspace/uk.json` | `9dfb4566eca47ede031627fa22b34da2cc0ee0e807684a51e7772f8e4448a78e` | `9dfb4566eca47ede031627fa22b34da2cc0ee0e807684a51e7772f8e4448a78e` |
| ` M` | `project.inlang/settings.json` | `6a2d8953900fb87576fb821cf630157472a1504ce322b627a338587fae056725` | `6a2d8953900fb87576fb821cf630157472a1504ce322b627a338587fae056725` |
| ` M` | `src/hooks.server.ts` | `8d04230ca6c85682047c4a8caad34b9b8a93250cc1775934b3abf45be8896e38` | `8d04230ca6c85682047c4a8caad34b9b8a93250cc1775934b3abf45be8896e38` |
| ` M` | `src/lib/components/organization-admin-sidebar.svelte` | `c705533faa8026d0a70a3a1954daf7bb2dd8fdb69a08de1797f9573031af29c1` | `c705533faa8026d0a70a3a1954daf7bb2dd8fdb69a08de1797f9573031af29c1` |
| `??` | `src/lib/embed/placement-origins.spec.ts` | `1ca9aabbcef0967a668ec8b4a3014776109c61bb4c94a1b4c26dc23826a94694` | `1ca9aabbcef0967a668ec8b4a3014776109c61bb4c94a1b4c26dc23826a94694` |
| `??` | `src/lib/embed/placement-origins.ts` | `7cbcd3ca51369d86619610155a15914952cbc35fdfae2875bb92d910b588e6eb` | `7cbcd3ca51369d86619610155a15914952cbc35fdfae2875bb92d910b588e6eb` |
| `??` | `src/lib/opinion-terminology.spec.ts` | `ad310d1638dedf562b1821907159f97f196e3d6b76a22a82b1bceea54e305de8` | `ad310d1638dedf562b1821907159f97f196e3d6b76a22a82b1bceea54e305de8` |
| `??` | `src/lib/organization-invitation-presentation.ts` | `43eebb26487e9a1661cdb6c79b11f2f658411369dae3c81ad5c6a412f667dc8f` | `43eebb26487e9a1661cdb6c79b11f2f658411369dae3c81ad5c6a412f667dc8f` |
| `??` | `src/lib/organization-invitation.spec.ts` | `832151fca8c6ecfbcdcbcd13c2a5679691d4aa1ebbf072b396f60f560204054b` | `832151fca8c6ecfbcdcbcd13c2a5679691d4aa1ebbf072b396f60f560204054b` |
| `??` | `src/lib/organization-invitation.ts` | `fa237cfaa26327d5eaa7b0a87fc9e493ec20b31e2ee2957a0bf43a84b9c3d9f1` | `fa237cfaa26327d5eaa7b0a87fc9e493ec20b31e2ee2957a0bf43a84b9c3d9f1` |
| ` M` | `src/lib/sentry.spec.ts` | `d7f32215c2e92cc515a37513422a3b63d92f92ed5e9ece252a2a2ab5767ea0d5` | `d7f32215c2e92cc515a37513422a3b63d92f92ed5e9ece252a2a2ab5767ea0d5` |
| ` M` | `src/lib/sentry.ts` | `1568d8eeccfaa50f3419a527c0afc1c5752a8ccbbc792ba6968e28b9642fdcac` | `1568d8eeccfaa50f3419a527c0afc1c5752a8ccbbc792ba6968e28b9642fdcac` |
| ` M` | `src/lib/server/account-authorization.ts` | `b8ad45e6b045d9d07610967128cf0892a23b9185de3828c818b7cab469d81322` | `b8ad45e6b045d9d07610967128cf0892a23b9185de3828c818b7cab469d81322` |
| `??` | `src/lib/server/account-organization-discovery.spec.ts` | `2719d91d02cbe0ff91a72edee96f2e19bef7e26acb61de4186a760ec1f626285` | `2719d91d02cbe0ff91a72edee96f2e19bef7e26acb61de4186a760ec1f626285` |
| `??` | `src/lib/server/account-organization-discovery.ts` | `bc930755be5b9c5a149cfba590dad026bbc53649b29c9bc70cb89eb6192037e6` | `bc930755be5b9c5a149cfba590dad026bbc53649b29c9bc70cb89eb6192037e6` |
| ` M` | `src/lib/server/auth-email.spec.ts` | `5df3459ad10770e27066a6041873e805e2f7c0237b01e326b762f03d302007e6` | `5df3459ad10770e27066a6041873e805e2f7c0237b01e326b762f03d302007e6` |
| ` M` | `src/lib/server/auth-email.ts` | `ab10787c4c9cb33e80482f40a73fb3c9247b086eceade63abb73d09cfab1f685` | `ab10787c4c9cb33e80482f40a73fb3c9247b086eceade63abb73d09cfab1f685` |
| `??` | `src/lib/server/auth-invitation-wiring.spec.ts` | `fde30115e604b9116347c49090bacda54f8d247e96ed2eaddf099f7d17ac09dc` | `fde30115e604b9116347c49090bacda54f8d247e96ed2eaddf099f7d17ac09dc` |
| `??` | `src/lib/server/auth-organization-invitation-access.spec.ts` | `0eafae30565f020c9af2fb3dd8d0572f8e8217ab60722ea56f5ba63256c4d14b` | `0eafae30565f020c9af2fb3dd8d0572f8e8217ab60722ea56f5ba63256c4d14b` |
| `??` | `src/lib/server/auth-organization-invitation-access.ts` | `e668493cc96178b05cdf3743901a06a650b63945c1fd22b048287f67f7a5ac93` | `e668493cc96178b05cdf3743901a06a650b63945c1fd22b048287f67f7a5ac93` |
| `??` | `src/lib/server/auth-organization-invitation-audit.spec.ts` | `9079cb94d0ea3ac6d2b4bb42f760dd7197c3d7412451e86a4cf0c927c26ecc3c` | `9079cb94d0ea3ac6d2b4bb42f760dd7197c3d7412451e86a4cf0c927c26ecc3c` |
| `??` | `src/lib/server/auth-organization-invitation-audit.ts` | `e0ef30b63ae3c6c6610800998aa384068fbdaae0c375035c1a96a828afa39c85` | `e0ef30b63ae3c6c6610800998aa384068fbdaae0c375035c1a96a828afa39c85` |
| ` M` | `src/lib/server/auth-redirect.spec.ts` | `0b2ed42aea6dd5c583cd6f7e2d9226831a0f7728854ae2d96b877d39b6b4c729` | `0b2ed42aea6dd5c583cd6f7e2d9226831a0f7728854ae2d96b877d39b6b4c729` |
| ` M` | `src/lib/server/auth-redirect.ts` | `e5c73cfe8f40c2a7de8303d7e340b7facdbc858b82eb16f2bfc7a49a895fcb24` | `e5c73cfe8f40c2a7de8303d7e340b7facdbc858b82eb16f2bfc7a49a895fcb24` |
| ` M` | `src/lib/server/auth.ts` | `849b754e5e986d2f46515a0d010d0833cd0f21446cc2e6f5fde8349be56623e8` | `849b754e5e986d2f46515a0d010d0833cd0f21446cc2e6f5fde8349be56623e8` |
| `??` | `src/lib/server/authorization-localization.spec.ts` | `fcda4c9b2a94d80e86f76751eb5993869e21054915550079ac1c1e99f646293a` | `fcda4c9b2a94d80e86f76751eb5993869e21054915550079ac1c1e99f646293a` |
| `??` | `src/lib/server/db/organization/analysis-card-output.schema.ts` | `b5c82852af8ad15ff17287f25e40354b201a32dc889283bbdbb48ce96e6e5e01` | `b5c82852af8ad15ff17287f25e40354b201a32dc889283bbdbb48ce96e6e5e01` |
| ` M` | `src/lib/server/db/organization/analysis.schema.ts` | `5e83b3984a062030bd6d005caaefdb271a93ac58d1c6192eeee9816c9786cd30` | `5e83b3984a062030bd6d005caaefdb271a93ac58d1c6192eeee9816c9786cd30` |
| ` M` | `src/lib/server/db/organization/conversation-embeds.schema.spec.ts` | `978250c4e6eaf11b2af650760a5d13ce0d30423f345c8285f3561b1eb5b845e8` | `978250c4e6eaf11b2af650760a5d13ce0d30423f345c8285f3561b1eb5b845e8` |
| ` M` | `src/lib/server/db/organization/conversation-embeds.schema.ts` | `8a62c7d281f643c3f26b59325a3a3ee79195cf7740ac885823dcd1e4dc042801` | `8a62c7d281f643c3f26b59325a3a3ee79195cf7740ac885823dcd1e4dc042801` |
| ` M` | `src/lib/server/db/organization/conversation-reports.schema.ts` | `6ac21a51c64b30517553915e90fe721bb9a6de870268f8a91be68ae89364638a` | `6ac21a51c64b30517553915e90fe721bb9a6de870268f8a91be68ae89364638a` |
| ` M` | `src/lib/server/db/organization/events.schema.ts` | `12e56eb3806c53addbd207b4816c3a1a22d9be8a8046680dbdb3fff1aa9ce254` | `12e56eb3806c53addbd207b4816c3a1a22d9be8a8046680dbdb3fff1aa9ce254` |
| ` M` | `src/lib/server/db/organization/schema.ts` | `4f3597e152f4e29f3c1d45498a791e16d17f94648daa12f3a7a69bd3b8f0378c` | `4f3597e152f4e29f3c1d45498a791e16d17f94648daa12f3a7a69bd3b8f0378c` |
| ` M` | `src/lib/server/organization-authorization.ts` | `3c9c6cd76080c35bcee5028caaf6cfe5f669bc290ca641793301a8f89ab2c673` | `3c9c6cd76080c35bcee5028caaf6cfe5f669bc290ca641793301a8f89ab2c673` |
| ` M` | `src/lib/server/organization-events.spec.ts` | `3ae0ef4bab5075f6f414d2755fbb136be4289590509a0a929c05b67c42fcb031` | `3ae0ef4bab5075f6f414d2755fbb136be4289590509a0a929c05b67c42fcb031` |
| ` M` | `src/lib/server/organization-events.ts` | `e4b8f9d09267da6a0e65565d8a022263f4037d9cc4d0c4e858d8ffb77e93b324` | `e4b8f9d09267da6a0e65565d8a022263f4037d9cc4d0c4e858d8ffb77e93b324` |
| ` M` | `src/lib/server/organization-navigation.ts` | `0b627f9483e5d6fac76ec6b32c1f587fee66b5cd43b4da20d17e744694f71684` | `0b627f9483e5d6fac76ec6b32c1f587fee66b5cd43b4da20d17e744694f71684` |
| `??` | `src/lib/server/organization-workspace-overview.spec.ts` | `7ea86d278b85190b41585c8fd1296218e8b2af76c023fc8e3fbafb6ed965c630` | `7ea86d278b85190b41585c8fd1296218e8b2af76c023fc8e3fbafb6ed965c630` |
| `??` | `src/lib/server/organization-workspace-overview.ts` | `a902667fe2759b95c938972c5599d78dfca67ffe61355806b76614b3cfb8ef36` | `a902667fe2759b95c938972c5599d78dfca67ffe61355806b76614b3cfb8ef36` |
| ` M` | `src/lib/server/repositories/ambassadors.ts` | `7b019e28d55524555d18fb083428dcd7ebf294186def27994dd5ebe80ed97cb6` | `7b019e28d55524555d18fb083428dcd7ebf294186def27994dd5ebe80ed97cb6` |
| ` M` | `src/lib/server/repositories/conversation-embeds.spec.ts` | `5c7d6e4d8b65ca1b6d7522eb557933bab782219cb1fb5982ce78b0f67a370b40` | `5c7d6e4d8b65ca1b6d7522eb557933bab782219cb1fb5982ce78b0f67a370b40` |
| ` M` | `src/lib/server/repositories/conversation-embeds.ts` | `f8618f824c7bce7d3a7723dbeedf9b42c5cd4610c95ece054ba80f22eef7f6d3` | `f8618f824c7bce7d3a7723dbeedf9b42c5cd4610c95ece054ba80f22eef7f6d3` |
| `??` | `src/lib/server/repositories/organization-invitations.spec.ts` | `03d5d3f005f6d2116b10078643eb6fd8b797431009d4c726bf085a2de823f8bd` | `03d5d3f005f6d2116b10078643eb6fd8b797431009d4c726bf085a2de823f8bd` |
| `??` | `src/lib/server/repositories/organization-invitations.ts` | `6fc5dd172cbc9b15cfdbad0cb09aea2597a0647a23aa8c621b85cebfa9947dae` | `6fc5dd172cbc9b15cfdbad0cb09aea2597a0647a23aa8c621b85cebfa9947dae` |
| `??` | `src/lib/server/repositories/organizations-discovery.spec.ts` | `117e2b2419dfe54a33732f7f40bfb0d083a8160c0e47c9f69f202e18cd17d6c4` | `117e2b2419dfe54a33732f7f40bfb0d083a8160c0e47c9f69f202e18cd17d6c4` |
| `??` | `src/lib/server/repositories/organizations-statement-metadata.spec.ts` | `97c5aee4990d79e1ab911fafb94cd162bda6cc301bdcc276f37221a63c83b409` | `97c5aee4990d79e1ab911fafb94cd162bda6cc301bdcc276f37221a63c83b409` |
| ` M` | `src/lib/server/repositories/organizations.ts` | `d958e31891c4c8986a45bf8651836d75605d2d950d3c28f7ecc24ad948b78e9c` | `d958e31891c4c8986a45bf8651836d75605d2d950d3c28f7ecc24ad948b78e9c` |
| `??` | `src/lib/server/repositories/participant-conversation-embeds-mode.spec.ts` | `6ae71031fa1d0fd57b43ac4d1c8e7efa7f52fce820a526ca71ee15fe21ba2ec2` | `6ae71031fa1d0fd57b43ac4d1c8e7efa7f52fce820a526ca71ee15fe21ba2ec2` |
| ` M` | `src/lib/server/repositories/participant-conversation-embeds.ts` | `7f5b670a3e74aa82f9aa866a58780ce48398a94d61f4feba739d99b873955015` | `7f5b670a3e74aa82f9aa866a58780ce48398a94d61f4feba739d99b873955015` |
| ` M` | `src/routes/(account)/+layout.server.ts` | `0d2e169f7d12b9db64530ef0d54240d0aa544cdc16eade31b126c8de907c7a9f` | `0d2e169f7d12b9db64530ef0d54240d0aa544cdc16eade31b126c8de907c7a9f` |
| ` M` | `src/routes/(account)/account/+page.server.ts` | `367cdbc06813864dac60387e2fe47691ae812bce0e8ffa16a9de7fd686920332` | `367cdbc06813864dac60387e2fe47691ae812bce0e8ffa16a9de7fd686920332` |
| ` M` | `src/routes/(account)/account/+page.svelte` | `04edccfc1a659065e1ac3434f6a7f73eedad80376e86cd14bf21988c719bfdd4` | `04edccfc1a659065e1ac3434f6a7f73eedad80376e86cd14bf21988c719bfdd4` |
| `??` | `src/routes/(account)/account/discovery.svelte.spec.ts` | `cd510c7a462aade8a4fe5dbb8b014d506f9beb8afbc8e5c9341c6e9111c0d8e9` | `cd510c7a462aade8a4fe5dbb8b014d506f9beb8afbc8e5c9341c6e9111c0d8e9` |
| `??` | `src/routes/(account)/account/invitations/[invitationId]/+page.server.ts` | `7420bef0e9fa3e9d28aa3739b2a19e2314b6959305d6b4396f09593adae7d73d` | `7420bef0e9fa3e9d28aa3739b2a19e2314b6959305d6b4396f09593adae7d73d` |
| `??` | `src/routes/(account)/account/invitations/[invitationId]/+page.svelte` | `dc73cbc98173d7127eb8f515dd6f93840f8ca38e790276b71df02bd87e8c2acd` | `dc73cbc98173d7127eb8f515dd6f93840f8ca38e790276b71df02bd87e8c2acd` |
| `??` | `src/routes/(account)/account/invitations/[invitationId]/invitation-consent.svelte.spec.ts` | `644f498edf9684e41bfcc06562254279c74eb470312985d7024c4baf615e481c` | `644f498edf9684e41bfcc06562254279c74eb470312985d7024c4baf615e481c` |
| `??` | `src/routes/(account)/account/invitations/[invitationId]/page.server.spec.ts` | `def0b5df4ac6b479ddfaa73080847c947a8631cebbe3f981fe62dc8e95f04979` | `def0b5df4ac6b479ddfaa73080847c947a8631cebbe3f981fe62dc8e95f04979` |
| `??` | `src/routes/(account)/account/page.server.spec.ts` | `4bf3c51812841ebc7d7c1eb3813808d4782d72f27cba56de250b87705bbdad3b` | `4bf3c51812841ebc7d7c1eb3813808d4782d72f27cba56de250b87705bbdad3b` |
| `??` | `src/routes/(account)/layout.server.spec.ts` | `8e20b120129f0d2dcdb45c837f5a66f6782928ad2c1008ad965384bf6005554b` | `8e20b120129f0d2dcdb45c837f5a66f6782928ad2c1008ad965384bf6005554b` |
| ` M` | `src/routes/(auth)/+layout.server.ts` | `e31b32f3ab12012a98545c3d461891cbffed708084155bc5c1e29eadd7601e8f` | `e31b32f3ab12012a98545c3d461891cbffed708084155bc5c1e29eadd7601e8f` |
| `??` | `src/routes/(auth)/auth-continuity.server.spec.ts` | `f388653f6fba2c20fd4854e62bb2424ce6cd8b5d2955574f43a94bd0977799c5` | `f388653f6fba2c20fd4854e62bb2424ce6cd8b5d2955574f43a94bd0977799c5` |
| `??` | `src/routes/(auth)/layout.server.spec.ts` | `d402c44a21ed918fdc5d1537876a6aeff51da10187ca6f270ad10b2d33f15b87` | `d402c44a21ed918fdc5d1537876a6aeff51da10187ca6f270ad10b2d33f15b87` |
| ` M` | `src/routes/(org)/o/[organizationSlug]/admin/+page.server.ts` | `5351cf48a3ef48def97e62448a180381167c8133fa289fb1499233486aa2a6d2` | `5351cf48a3ef48def97e62448a180381167c8133fa289fb1499233486aa2a6d2` |
| ` M` | `src/routes/(org)/o/[organizationSlug]/admin/+page.svelte` | `b08dfd8dc30925ced4966b7a4cbe6ea07447dd40e5448aadab4f95cc26b9356d` | `b08dfd8dc30925ced4966b7a4cbe6ea07447dd40e5448aadab4f95cc26b9356d` |
| ` M` | `src/routes/(org)/o/[organizationSlug]/admin/conversations/+page.server.ts` | `a268390aa657b31e4c5472586ed63d7cf51a1e78190562ef39bd75d6bc74beb6` | `a268390aa657b31e4c5472586ed63d7cf51a1e78190562ef39bd75d6bc74beb6` |
| ` M` | `src/routes/(org)/o/[organizationSlug]/admin/conversations/+page.svelte` | `6c61112f9b1c893e42dff3579ee7cc26e4a4d64d63cffa02cb318b581623f4e7` | `6c61112f9b1c893e42dff3579ee7cc26e4a4d64d63cffa02cb318b581623f4e7` |
| ` M` | `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/+layout.server.ts` | `bb370b00b99e7bdf73aaf20f176fd44f66f5629be6f53d5ecf3c8fdaa9223f71` | `bb370b00b99e7bdf73aaf20f176fd44f66f5629be6f53d5ecf3c8fdaa9223f71` |
| `??` | `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/access/+page.server.ts` | `582f454325af0c6dbabb0e58ca17788e777a7e8d85d0a7c31885a54a02e68a1c` | `582f454325af0c6dbabb0e58ca17788e777a7e8d85d0a7c31885a54a02e68a1c` |
| `??` | `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/access/page.server.spec.ts` | `9e84c9dcc0d0e3da48a798737fb41912dc6e0dbf92229d8903def3abc1b75af1` | `9e84c9dcc0d0e3da48a798737fb41912dc6e0dbf92229d8903def3abc1b75af1` |
| `??` | `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/layout.server.spec.ts` | `4cc6d27184cb67ca99cfc3e5c909d06231cb5c6291252dab5174fab892ff3071` | `4cc6d27184cb67ca99cfc3e5c909d06231cb5c6291252dab5174fab892ff3071` |
| ` M` | `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution/+page.server.ts` | `880d3229d8c6eb2148446ace4a0d13cb7c0ec6664be0ed24da6554751a66bcb2` | `880d3229d8c6eb2148446ace4a0d13cb7c0ec6664be0ed24da6554751a66bcb2` |
| ` M` | `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution/+page.svelte` | `e5c487099095eda1bb609d77544f417c5092a2a36d9114c5e2ed16e2f8d14e23` | `e5c487099095eda1bb609d77544f417c5092a2a36d9114c5e2ed16e2f8d14e23` |
| `??` | `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution/legacy-revocation.ssr.spec.ts` | `0982bd7ce8f83c3e4e94cc71a529ff09a686e85aa92d7ed32a9b06c2892c004b` | `0982bd7ce8f83c3e4e94cc71a529ff09a686e85aa92d7ed32a9b06c2892c004b` |
| ` M` | `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution/page.server.spec.ts` | `c6ccde4e23c33dba7c283dbab75c7ee7614316f465d32b81a8c104500de0d11a` | `c6ccde4e23c33dba7c283dbab75c7ee7614316f465d32b81a8c104500de0d11a` |
| ` M` | `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/+page.svelte` | `2e101cf9981b288063a8185b99a33b61f12cea17ec6b523fe7c33e1f1bd2759e` | `2e101cf9981b288063a8185b99a33b61f12cea17ec6b523fe7c33e1f1bd2759e` |
| ` M` | `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/[statementId]/+page.svelte` | `7e4a32b2c4f938bf5b7d4e9d4aa09cb9bd4bf174ec1bb255eb18462ecbd4126b` | `7e4a32b2c4f938bf5b7d4e9d4aa09cb9bd4bf174ec1bb255eb18462ecbd4126b` |
| `??` | `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/creation-permission.svelte.spec.ts` | `596dc6201562261263b4853efc1464bd448d3e082b5225e22cc0db200ffc065d` | `596dc6201562261263b4853efc1464bd448d3e082b5225e22cc0db200ffc065d` |
| ` M` | `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/new/+page.server.ts` | `af24455d46f76b15d2056b1795298f49697aea87424fcd7b7a2387262d31f988` | `af24455d46f76b15d2056b1795298f49697aea87424fcd7b7a2387262d31f988` |
| `??` | `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/new/page.server.spec.ts` | `4e190f50f448d1e259762f561b3639fba2e0d61c5604219496f1a672ae01b80c` | `4e190f50f448d1e259762f561b3639fba2e0d61c5604219496f1a672ae01b80c` |
| `??` | `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/opinion-terminology.svelte.spec.ts` | `36c9aca52dbc7cecd24749ae37b76ce81377fb8aae3da5ee014634c887af5c08` | `36c9aca52dbc7cecd24749ae37b76ce81377fb8aae3da5ee014634c887af5c08` |
| `??` | `src/routes/(org)/o/[organizationSlug]/admin/discovery.server.spec.ts` | `297b0c64f2c0401776452b7b9df332cdd702d09e2f7c7282be5cb899d54ff4e8` | `297b0c64f2c0401776452b7b9df332cdd702d09e2f7c7282be5cb899d54ff4e8` |
| `??` | `src/routes/(org)/o/[organizationSlug]/admin/discovery.spec-fixtures.ts` | `3f6dd592b55b6b531c7f0920c3c9b5ba46819e9ae555ca40e8517f75baf67969` | `3f6dd592b55b6b531c7f0920c3c9b5ba46819e9ae555ca40e8517f75baf67969` |
| `??` | `src/routes/(org)/o/[organizationSlug]/admin/discovery.svelte.spec.ts` | `2d0113e602111c4df7d408275e199877b0d3768464382643b9289d67983d2eb4` | `2d0113e602111c4df7d408275e199877b0d3768464382643b9289d67983d2eb4` |
| ` M` | `src/routes/(org)/o/[organizationSlug]/admin/members/+page.server.ts` | `64b0714c6ffc71a3202ef3976c572604f613a9f80fc0d5f56e1d686efd776391` | `64b0714c6ffc71a3202ef3976c572604f613a9f80fc0d5f56e1d686efd776391` |
| ` M` | `src/routes/(org)/o/[organizationSlug]/admin/members/+page.svelte` | `75f71f69a0c5b650e4b0266770c435993a1de42ed583f7c3f9f79ebee2baac03` | `75f71f69a0c5b650e4b0266770c435993a1de42ed583f7c3f9f79ebee2baac03` |
| `??` | `src/routes/(org)/o/[organizationSlug]/admin/members/invitations-panel.spec.ts` | `0d8bab0fab0f28777509eccc63d655753cc0a212f2f11d530527ef6e046e3f94` | `0d8bab0fab0f28777509eccc63d655753cc0a212f2f11d530527ef6e046e3f94` |
| `??` | `src/routes/(org)/o/[organizationSlug]/admin/members/invitations-panel.svelte` | `174568c8a5b921c36b0a545beb544dbae5e5c28228ccd9254e07ae0534ef4543` | `174568c8a5b921c36b0a545beb544dbae5e5c28228ccd9254e07ae0534ef4543` |
| `??` | `src/routes/(org)/o/[organizationSlug]/admin/members/invitations-panel.svelte.spec.ts` | `89c37495a24dc849fb71f8ba907afa82eb056a9ec60526ca1e677f775dddfe03` | `89c37495a24dc849fb71f8ba907afa82eb056a9ec60526ca1e677f775dddfe03` |
| `??` | `src/routes/(org)/o/[organizationSlug]/admin/members/invitations.remote.spec.ts` | `3581556205b24efb50ca4ad7d0a3f7a90660c1a86caacb7d67ff3a7e6744c1be` | `3581556205b24efb50ca4ad7d0a3f7a90660c1a86caacb7d67ff3a7e6744c1be` |
| `??` | `src/routes/(org)/o/[organizationSlug]/admin/members/invitations.remote.ts` | `b2f145f98cca9302401ebd8fe1ebafdf6afeeeff2656143524faf139eb57bb7c` | `b2f145f98cca9302401ebd8fe1ebafdf6afeeeff2656143524faf139eb57bb7c` |
| `??` | `src/routes/(org)/o/[organizationSlug]/admin/members/members-loader.spec.ts` | `3a1ee2e074ef1fb7e8ca3d37ff2e4bd0f875052254c75e8099ee07f87beba33d` | `3a1ee2e074ef1fb7e8ca3d37ff2e4bd0f875052254c75e8099ee07f87beba33d` |
| `??` | `src/routes/(org)/o/[organizationSlug]/admin/members/members-page.svelte.spec.ts` | `bde5b882ebb44d515ed0b4dcd79d0ce54f725b5388dbf536d1ae90f8f2c9e63a` | `bde5b882ebb44d515ed0b4dcd79d0ce54f725b5388dbf536d1ae90f8f2c9e63a` |
| ` M` | `src/routes/(org)/o/[organizationSlug]/admin/settings/embeds/+page.server.ts` | `96a4fd959b6d255498c0120d51666f35fbe083a28d3496332ec9b1748d79db28` | `96a4fd959b6d255498c0120d51666f35fbe083a28d3496332ec9b1748d79db28` |
| ` M` | `src/routes/(org)/o/[organizationSlug]/admin/settings/embeds/+page.svelte` | `0f5de6a74d1dcfc9d30c1d0f762e51e074255f972873fa19a496dcf4b74d5c46` | `0f5de6a74d1dcfc9d30c1d0f762e51e074255f972873fa19a496dcf4b74d5c46` |
| ` M` | `src/routes/(org)/o/[organizationSlug]/admin/settings/embeds/page.server.spec.ts` | `f704325104cbd993592eb00c3dfd8de8ac2a957709564af09fff9f506097ee39` | `f704325104cbd993592eb00c3dfd8de8ac2a957709564af09fff9f506097ee39` |
| `??` | `src/routes/(org)/o/[organizationSlug]/admin/sidebar-discovery.spec-fixture.svelte` | `32b0c1e449f0a539c6560638d40013da3f0f7e75c2f1d2ccd075a9a04e7f851e` | `32b0c1e449f0a539c6560638d40013da3f0f7e75c2f1d2ccd075a9a04e7f851e` |

## Exact focused selectors

All technical selector paths are listed to permit reproduction without exposing test contents.

### server
- `src/routes/(account)/account/page.server.spec.ts`
- `src/lib/server/account-organization-discovery.spec.ts`
- `src/lib/opinion-terminology.spec.ts`
- `src/routes/(auth)/auth-continuity.server.spec.ts`
- `src/routes/(org)/o/[organizationSlug]/admin/members/members-loader.spec.ts`
- `src/routes/(auth)/layout.server.spec.ts`
- `src/lib/server/authorization-localization.spec.ts`
- `src/routes/(org)/o/[organizationSlug]/admin/discovery.server.spec.ts`
- `src/routes/(account)/account/invitations/[invitationId]/page.server.spec.ts`
- `src/routes/(account)/layout.server.spec.ts`
- `src/lib/organization-invitation.spec.ts`
- `src/lib/server/auth-email.spec.ts`
- `src/lib/sentry.spec.ts`
- `src/lib/server/organization-workspace-overview.spec.ts`
- `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/access/page.server.spec.ts`
- `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/layout.server.spec.ts`
- `src/lib/server/auth-redirect.spec.ts`
- `src/lib/server/auth-permissions.spec.ts`
- `src/lib/server/auth-invitation-wiring.spec.ts`
- `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/new/page.server.spec.ts`
- `src/routes/(org)/o/[organizationSlug]/admin/members/invitations-panel.spec.ts`
- `src/lib/server/repositories/organizations-discovery.spec.ts`
- `src/lib/server/repositories/organizations-statement-metadata.spec.ts`
- `src/routes/(org)/o/[organizationSlug]/admin/members/invitations.remote.spec.ts`
- `src/lib/server/auth-organization-invitation-access.spec.ts`
- `src/lib/server/auth-organization-invitation-audit.spec.ts`
- `src/lib/server/repositories/organization-invitations.spec.ts`
- `src/lib/embed/placement-origins.spec.ts`
- `src/lib/server/db/organization/conversation-embeds.schema.spec.ts`
- `src/lib/server/organization-events.spec.ts`
- `src/lib/server/repositories/conversation-embeds.spec.ts`
- `src/lib/server/repositories/participant-conversation-embeds-mode.spec.ts`
- `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution/legacy-revocation.ssr.spec.ts`
- `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/distribution/page.server.spec.ts`
- `src/routes/(org)/o/[organizationSlug]/admin/settings/embeds/page.server.spec.ts`

### client
- `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/creation-permission.svelte.spec.ts`
- `src/routes/(org)/o/[organizationSlug]/admin/members/members-page.svelte.spec.ts`
- `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/opinion-terminology.svelte.spec.ts`
- `src/routes/(account)/account/invitations/[invitationId]/invitation-consent.svelte.spec.ts`
- `src/routes/(org)/o/[organizationSlug]/admin/members/invitations-panel.svelte.spec.ts`
- `src/routes/(org)/o/[organizationSlug]/admin/discovery.svelte.spec.ts`
