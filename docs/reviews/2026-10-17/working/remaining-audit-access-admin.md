# Read-only remaining-work inventory — access/admin slice

**Correction after exact candidate extraction and independent verification:** the Access `+page.server.ts` and `page.server.spec.ts` were **missing**, not zero-byte tracked files, at production commit `b865449`. Earlier zero-byte wording below is superseded by the measured preimage in [finish-01](finish-01-access-guard.md) and [verify-01](verify-01-access-guard.md). The route-guard omission and narrow fix recommendation remain valid.

## Version and evidence boundary

Audit of tickets **01–06, 13–15, 19, 22**. Compared actual working source in shared Root (HEAD `15daacbb5e973af9bec81a4814aba90e7c93c474`, dirty) against **production 0.1.20 commit `b865449219fe04c546650c62bf36c90fb40041e2`**, not merely against Root HEAD or the number of release files. `git show` inspected public source only; no commit identity/log metadata was displayed.

Read AGENTS, development, frontend, access-control, conversation-administration, i18n, review DECISIONS, canonical tickets, current matrix, individual acceptance-report dispositions and focused fix handoffs. Historical source handoffs saying “runtime pending” are superseded by their later acceptance reports. The matrix's global no-build/no-release language is superseded **only for the clean 16-file candidate**, by `verified-release-execution.md`, especially its final rollout addendum. That candidate passed i18n/types, standard server/Chromium tests **525 passed / 75 default skips**, Python **53 passed**, lint/format and Node build; staging/production operational checks passed. Authenticated deployed interaction was **not** performed. Those gates do not cover all dirty Root changes.

No tests, package commands, application requests, browser/session actions, SQL, jobs, or runtime operations were performed for this audit. No code/index/HEAD modifications. CLI stdout/stderr were privately redirected before execution under umask 077. The only repository write is this report. Local healthy-server/browser/grants preservation is inherited handoff state, not freshly queried runtime evidence.

Classification applies to the requested ticket scope, not an assertion that every historical editorial extra must block release. Multiple dispositions identify materially separate subscopes.

## Priority findings

1. **Smallest concrete unreleased permission fix: Access page load, tickets 01/19.** Production's `access/+page.server.ts` is a **zero-byte tracked file**, not a functioning guard. Root's 19-line load independently resolves trusted organization/conversation and awaits `conversationAccess:manage`. Production `access/access.remote.ts` is byte-identical to Root and repository grant operations already enforce management permission: this is a misleading/unauthorized page-shell exposure, **not proven candidate-data leakage or unauthorized grant mutation**. Historical Root failure and 4-case postfix establish exactly this distinction. One production file plus its route spec can fix it without any schema or role changes.
2. **03 is not a two-file release against production.** Root's new overview union depends on scoped `getOverview`, ambassador discovery, navigation and route composition absent/different in production. Copying only the recently authored union helper and overview loader would omit prerequisites. Production `getOverview` still requires workspace access and counts all organization conversations; Root restricts scoped counts and member totals. Never broaden the production guard just to make the new helper callable.
3. **05 and 14 have concrete unreleased fixes, not merely open QA lists.** Production creation load trusts parent data; Root adds independent creation permission and hides the Add anchor. Production moderation repository is draft-only, so published→denied cannot succeed through it; Root adds expected-status/concurrency handling. Production statement reads use organization-wide participant-data permission, incorrectly redacting scoped moderator metadata; Root uses conversation permission twice.
4. **13/19 contain baseline functionality but are not wholly baseline.** Existing flow editor/order/archive and scoped grant/remote ACL are already production code. Canonical combined result detail/legacy Answers redirects, observer presentation, discovery and related permission fixes have real Root deltas. Do not redevelop the baseline mechanisms or claim no release is needed for the entire ticket.
5. **22 is not a schema-free retirement-only release.** Production still has working organization policy/host actions. Root standalone conversation embedding additionally reads/writes `authorization_mode`, absent from production schema. Retiring controls without the coordinated replacement can strand production setup. Do not pull 0022/report/worker schema as an incidental dependency of a small access fix.

## Per-ticket inventory and minimum next work

Paths below are relative to Root. For brevity **C** means `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]`, **O** means `src/routes/(org)/o/[organizationSlug]/admin`, **R** means `src/lib/server/repositories/organizations.ts`. Line numbers are Root unless explicitly marked production.

### 01 — LOCALLY_VERIFIED_NEEDS_RELEASE

- **Source:** `src/lib/server/account-organization-discovery.ts:8` (`listAccountOrganizations`, absent in production); account `+page.server.ts:load` adds server membership discovery where production returns only conversation history. Account `+page.svelte` renders the new organization section. Discovery delegates to trusted auth organizations and scoped/ambassador repositories; membership alone does not confer administration.
- **Evidence:** acceptance-01 original 13/1 and separate postfix **4/0**, not summed. Access guard at `C/access/+page.server.ts:6–19`; source/spec are zero-byte production placeholders versus Root nonempty implementations.
- **Minimum patch:** For the concrete Access defect, only that load plus `access/page.server.spec.ts`; reuse production repository and existing 404 messages. Full Account feature additionally needs account discovery/load/UI, existing account-domain message additions and ambassador discovery dependency (`ambassadors.ts:listAssignedConversationSummaries`, Root line847), not arbitrary changes in all those files.
- **Next do/test/verify:** Ship the narrow Access correction first (plan below), then separately reconcile full Account discovery closure. Nine authored route Vitest cases remain unexecuted according to handoff; actual four-case Root retest already ran. Candidate's standard tests do not validate the missing load.

### 02 — IMPLEMENTED_NEEDS_VERIFICATION; core LOCALLY_VERIFIED_NEEDS_RELEASE

- **Source:** `src/lib/server/auth.ts:createAuth` adds invitation access/audit hooks and optional invitation sender; `auth-email.ts:34,85` adds that sender. `auth-organization-invitation-access.ts` and `auth-organization-invitation-audit.ts` are absent in production. `O/members/invitations-panel.svelte` and `invitations.remote.ts` are zero-byte in production; Root implements them. Thus existing Better Auth membership support is baseline, but this administrator/recipient flow is not fully shipped.
- **Evidence:** acceptance-02 separate original **10/0/10 blocked**, mail smoke **5 PASS**, lifecycle **12/0/1 blocked**. Local invite/explicit acceptance, live resend/revoke, normal signup/password login and bounded role persistence work. Actual elapsed expiry, expired-resend replacement, invitation-first registration return and isolated verification auto-sign-in continuity are unproven. Provider delivery is unproven, not failed.
- **Minimum patch/dependencies:** Coherent auth hooks + sender + invitation service/presentation, Members load/panel/remotes, account invitation recipient routes and focused six-locale domain/registration. Trace callback/expiry and guards before selecting exact hunks. Development mailbox adapter/routes are local test infrastructure, not a substitute production sender; do not blindly copy Root `auth.ts` development additions. No new expiry/limit policy or combined-conversation consent bypass.
- **Next:** Independently source-review expired replacement/callback boundaries, then obtain explicit isolated lifecycle/delivery authorization. No new invite or user was created here. Full ticket cannot be marked DONE from enabled UI or local sink tests.

### 03 — LOCALLY_VERIFIED_NEEDS_RELEASE

- **Source:** `R:getOverview:475` scopes counts/members; `ambassadors.ts:listAssignedConversationSummaries:847` supplies membership-bound assignments. New `organization-workspace-overview.ts:19` unions/deduplicates authorized rows. `O/+page.server.ts:load`, conversation-list loader, organization navigation, conversation layout/sidebars select authorized destinations. Production lacks the new union helper and ambassador summary method; production overview has unrestricted counts after workspace permission, not Root's assigned-scope DTO.
- **Evidence:** acceptance-03 original eight navigation passes; separate **5/0** retest resolves observed overview0/list1. Helper's **8 Node tests** are historical pure/mock evidence, not repository/runtime proof.
- **Minimum patch:** Full scoped overview/discovery chain above plus role-aware UI/messages; isolate repository hunks from unrelated moderation and report work. Needs Account/organization destination consumers reconciled, not 0022.
- **Next:** Extract exact production-compatible closure, run helper/repository authorization tests and scoped/ambassador/owner discovery-count smoke; independent reviewer checks no organization totals/member directory/foreign-detail leakage.

### 04 — LOCALLY_VERIFIED_NEEDS_RELEASE

- **Source:** `organization-authorization.ts:168–172` now uses `organization_authorization_conversation_denied`; production uses hardcoded English. Same delta covers permanent-account and organization-operation denial. Broader Account/overview/ambassador UI and focused catalog changes also differ from production (e.g. production overview still has hardcoded Create/See all/empty copy).
- **Evidence:** acceptance-04 original **54/1**, separate postfix **14/0** across six locales. Permanent-account message is catalog/generated-only, not rendered; no native-human certification claim.
- **Minimum patch:** Three authorization message families in all six `messages/common/{locale}.json` files plus authorization-module calls can release independently of broader UI changes. Do not copy whole unrelated catalog churn; other surface messages should travel with owning features.
- **Next:** Compile/parity/typecheck exact patch and independent localized-denial check after authorization behavior is retained. Not a security permission expansion.

### 05 — LOCALLY_VERIFIED_NEEDS_RELEASE

- **Source:** `C/statements/new/+page.server.ts:11,28,38` shares `resolveCreationContext`; load/action independently authorize `statement:create` before body parsing. Production load uses parent only; action relies on later repository guard. `C/+layout.server.ts:60,114` adds presentation capability; `statements/+page.svelte` gates only Add anchor. Existing create repository permission is baseline.
- **Evidence:** acceptance-05 original **12/1**, separate **8/0** postfix; source author **19 Node cases**, independent review clean. Vitest fixtures/full current checks not executed by that source task.
- **Minimum patch:** These three production-file hunks plus creation regression and affected typed fixtures; no new copy/schema. Full overview hierarchy additionally requires its separate overview Svelte delta/messages (prominent voting/report/copy with fallback, dialog, compact counters and no duplicate pending list).
- **Next:** Small independent creation-permission patch is a good second choice after Access. Owner positive; global/scoped viewer/moderator document/data/action403 before parsing; legitimate read/moderation retained. Independent reviewer must not attribute the UI defect to unauthorized persistence.

### 06 — IMPLEMENTED_NEEDS_VERIFICATION; existing fixes LOCALLY_VERIFIED_NEEDS_RELEASE

- **Source:** Slovak changes in `messages/conversation/{statements,results,public-report,clustering,...}/sk.json`, relevant admin domains and common status messages; context-specific opinion-status presentation/call sites avoid changing generic conversation gender. Production catalogs differ, not simply a testing-only gap.
- **Evidence:** acceptance-06 original **8/1/3**, separate **7/0/1 blocked** postfix resolves masculine opinion agreement and persistent participant Slovak UI. READY-report rendering remains unavailable. Exact3/1/search assumption is explicitly NOT APPLICABLE.
- **Minimum patch:** Slovak terminology/grammar hunks and context-specific status helper/call sites; retain English/other languages, technical IDs and organization-authored content. Separate from analysis/report schema changes.
- **Next:** Catalog/placeholder and focused status rendering checks; use an authorized genuine ready report when available for the remaining result-control copy. Missing result fixture is not a concrete new code defect or justification to run analysis here.

### 13 — LOCALLY_VERIFIED_NEEDS_RELEASE

- **Source:** `C/flow/[flowCardId]/+page.server.ts:10,22–46` adds canonical results/privacy permissions; production requires flow management and returns active editor data only. Root detail Svelte combines chart/answers/collapsible editor; inventory adds archive history. Old `answers` loaders redirect to canonical destinations; conversation layout removes Answers nav.
- **Evidence:** acceptance-13 **12/0** on Root, including actual two-card swap/restoration, stale409, occupied409, archive history and viewer valid-action403. No new implementation was written during that QA session. That does not make its tested source equal to production.
- **Minimum patch:** Canonical inventory/detail loaders and Svelte views, old Answers redirects, navigation and required card-editor/message changes; existing repository card-answer/order/archive machinery should be reused, not rebuilt. Extract only related repository changes if required by the selected projection contract, not report freezing/schema.
- **Next:** Verify exact import/DTO closure against production and run canonical route/render regressions. Fresh active-answered/accepted archive mutation was not part of the latest run; historical evidence stays distinct. No analysis pipeline required for whole-conversation card detail.

### 14 — LOCALLY_VERIFIED_NEEDS_RELEASE (two independent concrete defects)

- **Source:** `R:moderateStatement:2331` adds expected draft/published status, rejects invalid transitions, guards status/revision and locks event source row before atomic update. Production line2321 accepts only draft state, preventing published denial. `C/statements/statement-moderation.server.ts:8–18,20–50` wires validated expected status; list/detail controls send it. `R:findStatementById:2669` and `listStatements:2943` switch participant-data checks to conversation scope; production lines2645/2917 use organization-wide checks.
- **Evidence:** acceptance-14 actual transition postfix and latest **7/0** metadata/privacy/layout retest; independent transition/metadata reviews no blockers. Author Node checks do not prove PG concurrency/immutable history. Twenty SQL history cases, mounted late-vote/receipt replay and full current ledger certification remain unexecuted.
- **Minimum patch:** Metadata alone is just the two permission-check hunks plus focused regression; compatible with existing production ACL. Transition patch needs repository mutation + request schema/helper + list/detail affordances/tests. Containment/localized reason presentation are separate UI hunks. Do not copy the entire organizations repository (it also holds03 changes).
- **Next:** After Access/creation fixes, metadata-only patch is another small candidate. For transition release separately require allowed-transition/stale/rejected-terminal and atomic ledger/concurrency review/testing with explicit database authorization; preserve votes/body and append-only history.

### 15 — DONE (bounded requested feature shipped)

- **Source:** `C/settings/+page.svelte:84,92,354` retains values via `update({reset:false})`, reconciles canonical state and toast/focus handling. Actual Root file is **byte-identical to production** (SHA256 `879845290a623916f154c54aac0e279db20551ff38873919975cae52bece1bde`). No settings rerelease patch needed.
- **Evidence:** Root acceptance-15 **10/0** EN/SK actual repeated saves/failure retention; clean exact candidate checks/build and actual operational deployment at0.1.20. Authenticated deployed repeated-save smoke not performed; do not claim it was.
- **Next:** Optional designated-account production smoke under future authorization, not invented outstanding implementation. Upload/no-JS/outage/speech extras are not established core defects.

### 19 — LOCALLY_VERIFIED_NEEDS_RELEASE for presentation/integration; PRODUCT_DECISION for outsider/experiment/export policy

- **Source:** `auth-permissions.ts` is **byte-identical production/Root**; `R:listConversationAccessGrants:259`, `setConversationAccess:337`, `revokeConversationAccess:428` and `C/access/access.remote.ts` already exist with scoped guards. No new organization role needed. Root `C/access/+page.svelte` wording and page guard differ; shared01/03 discovery and14 metadata fixes also matter. Existing scoped ACL is not newly unshipped work.
- **Evidence:** acceptance-19 **10/0/1 blocked** current-member viewer→moderator→revoke, one real denial, revocation redirects and foreign/canonical mutation denials. Populated report/CSV unavailable.
- **Minimum patch:** Access observer wording/catalog hunks + narrow page guard; combine only explicitly selected discovery/metadata dependencies in later issues. Full outsiders flow depends on02 and product choice, not new permission bundles.
- **Next:** Ship the page guard first. Retain current explicit organization consent and current ACL; ask product before combined email, exploratory creation or exports. No inferred export grant or screenshot prevention.

### 22 — LOCALLY_VERIFIED_NEEDS_RELEASE; schema-coordinated implementation, not the next small issue

- **Source:** `O/settings/embeds/+page.server.ts:6–32` resolves trusted organization, authorizes update, redirects GET and throws410 for four retired actions. Production implements policy/host management instead. Root `conversation-embeds.ts:createPlacement` writes conversation mode; `participant-conversation-embeds.ts:147–165,217–238` distinguishes standalone versus legacy restrictions. Root `db/organization/conversation-embeds.schema.ts:133–135` adds `authorization_mode`, **absent in production**, with new checks and relaxed optional-description/name uniqueness rules.
- **Evidence:** acceptance-22 **7/0/2 blocked** Root current surfaces. Prior16/17 creation proof reused nonadditively. Trusted legacy snippet/mounted-disable compatibility unexecuted; later23 positive mounting is not proof of these legacy cases.
- **Minimum patch/dependencies:** Navigation/retirement is small code but not sufficient full-ticket delivery. Standalone distribution/participant resolver needs16/17/source/domain/legacy compatibility plus deliberately reviewed schema/migration release. Do not copy current 0022 wholesale or retire old controls before proving replacement on production's0000–0021 schema.
- **Next:** Dedicated dependency/schema isolation and legacy compatibility plan under separate authorization. No schema release implied by the successful0.1.20 settings/loader release.

## FIRST recommended issue — Access page authorization (01/19)

**Why:** Concrete source-proven production omission; already parent-reviewed and actual Root retested; smallest behavioral patch; no SQL/migration/provider/email, role policy or message-domain expansion. It improves route boundary correctness without overstating a data leak. Assign one issue, finish and independently verify before another.

1. **Do:** In a separately authorized clean candidate based on `b865449`, replace only `C/access/+page.server.ts`'s empty blob with reviewed Root load. Include `C/access/page.server.spec.ts`'s nine mocked orchestration cases. Production-file SHA256 `582f454325af0c6dbabb0e58ca17788e777a7e8d85d0a7c31885a54a02e68a1c`; spec SHA256 `9e84c9dcc0d0e3da48a798737fb41912dc6e0dbf92229d8903def3abc1b75af1`. Do not import whole Access Svelte, organizations repository, localization or0022 deltas. Existing generic English authorization error can remain for this exact no-new-copy fix;04 is separate.
2. **Test (future authorization only):** Execute the normal focused route tests, types/lint/build and appropriate standard suite on that exact candidate. Prove owner/admin allowed; scoped viewer/moderator denied; unknown/foreign resolution denies; permission awaited; no grant/candidate reads on rejection. Preserve normal default skips rather than inventing full-PG coverage.
3. **Independent verify:** Review minimal candidate diff/import closure against production; authorized representative owner Access200, scoped document403 and data outer200/node403, legitimate own-conversation read200. Existing remote grant/search denial must remain unchanged. Reuse prior bounded Root evidence only as prior evidence; any fixture/session changes require separate permission and restoration plan.
4. **Release gate:** Only after independent acceptance and explicit release authorization, normal clean-candidate release process. No deployment is authorized by this report.
