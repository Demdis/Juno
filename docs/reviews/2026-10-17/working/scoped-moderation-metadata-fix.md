# REALAPP14-P-D01 — scoped moderation metadata read fix

**Source-only handoff; not live acceptance.** This addresses under-disclosure to an authorized
conversation moderator, not missing storage or a demonstrated data leak. Independent source review
and fresh parent-owned read/layout/viewer QA remain required. No matrix, ticket or historical report
was changed: original14 remains historical **0 PASS / 1 FAIL / 3 BLOCKED**; the separate latest
postfix remains **3 PASS / 1 FAIL / 2 BLOCKED**, not additive and not promoted here.

## Exact task delta

All paths below are absolute. Pre-existing shared-worktree changes are retained, not claimed here.

1. `/Users/beowulf/code/demdis/juno/src/lib/server/repositories/organizations.ts`
   - `findStatementById`: replace only the existing `canReadParticipantData` check from
     `authorization.has(organizationId, { participantData: ['read'] })` with
     `authorization.hasConversationPermission(organizationId, conversationId,
     { participantData: ['read'] })`.
   - `listStatements`: make exactly the same check replacement.
   - Both existing scoped statement-read guards remain before data reads. Trusted organization,
     conversation and detail statement-ID SQL predicates, author/reviewer identity lookups, selected
     fields, timestamps and all DTO/redaction branches are unchanged. No reviewer field was added to
     list. Other organization-wide participant-data checks were not changed.
2. `/Users/beowulf/code/demdis/juno/src/lib/server/repositories/statement-published-denial.test.mjs`
   - Reuse the existing safe direct-Node module-mock harness; add three focused source/actual-ACL
     regressions, without a general query mock runner. Add two command-schema rejection inputs for
     forged `canReadParticipantData` and `permissions` flags.
3. `/Users/beowulf/code/demdis/juno/docs/reviews/2026-10-17/working/scoped-moderation-metadata-fix.md`
   - This source handoff, created mode0600 under umask077. No root `working/` artifact was created.

The existing request-bound organization repository remains the owner. Its metadata authorization now
uses the same conversation-aware ACL as layout. The unchanged ACL first checks global organization
permission and only then an active grant for that organization/conversation. No permission policy,
grant, endpoint, column, UI control, or browser-supplied authority was added. The prior moderation
transition/expectedStatus, row-lock and atomic-history implementation was not edited. No resurrection
or archived moderation was added.

## Privacy matrix — source/ACL expectations, NOT live acceptance

| Actor/scope | Statement read | Existing protected fields | Evidence executed here |
| --- | --- | --- | --- |
| Conversation moderator, granted conversation | Allowed | List reason/type and author retained; detail reason/type, reviewer ID/identity and author retained | Actual central ACL returns true for metadata; source assertions verify canonical arguments and unchanged projections/lookups. Successful read DTO execution NOT tested. |
| Conversation viewer (or global viewer with viewer grant) | Allowed | Existing null redaction remains; detail reviewer lookup skipped | Actual central ACL returns false for metadata; source assertions verify existing null branches. Successful viewer read DTO execution NOT tested. |
| Global owner/admin, own organization | Allowed | Existing protected metadata retained by global-first permission | Actual central ACL true; fake grant provider not called for authorized organization, including another conversation. Source projections unchanged. |
| Participant without grant | Denied | No protected read | Actual repository list/detail throw403 before any database select; zero reads. |
| Grant for another conversation | Denied in requested foreign conversation | No protected read | Actual list/detail throw403 before any select; zero reads. |
| Grant in another organization | Denied in requested foreign organization | No protected read | Actual list/detail throw403 before any select; zero reads. |

These are fake role/grant inputs to the actual ACL, not real membership/grant changes. Foreign-scope
assertions depend on the organization-scoped grant provider contract; they do not replace real tenant
query isolation QA. Source tests check trusted org/conversation/id predicates and canonical method
arguments, not database execution. The strict existing moderation-command schema rejects client
scope, actor and permission flags; no new command/read API was added.

## Checks actually executed

- Installed **Node24.22.0**, direct `node --test
  src/lib/server/repositories/statement-published-denial.test.mjs`: **26 PASS / 0 FAIL / 0 SKIP**.
  This includes the prior23 direct cases and the three new source/ACL cases. Existing command-schema
  case also rejects forged metadata permission flags. Existing Svelte server-target compiler checks
  and moderation catalog parity checks run inside this suite; neither is browser acceptance.
- Installed direct Prettier CLI, check of the two source/test files: **pass**. Only the touched test
  file was formatted; no unrelated formatting was performed.
- Scoped `git diff --check` of those source/test paths: **pass** (tracked diff); the untracked test
  file is independently covered by Prettier.
- Inspected final source diff: only the two metadata checks belong to this task; other repository
  hunks predate it and were left intact.

The direct suite constructs SQL with pure Drizzle/schema modules for its pre-existing in-memory
moderation cases; no SQL is evaluated by a database. Unused services, request context and translations
are module-mocked; no actual SDK/config/Vite/provider bootstrap, database client connection or HTTP
occurs. New successful metadata-read coverage deliberately stops at source + actual ACL assertions;
it does not claim list/detail materialization, persisted reviewer resolution or live layout behavior.

**UNEXECUTED:** all20 PostgreSQL moderation-history cases (not retried), Vitest/PG suites, root type
check/test/full suite/build, ESLint, browser/HTTP/auth replay, actual successful list/detail metadata
reads, viewer DTO read/replay, EN/SK geometry/keyboard and mounted participant/receipt/ledger checks.
No newly authored Vitest or PG cases are claimed as executed. Parent owns independent review and
fresh normal read/layout/viewer retest; no further moderation is needed for this fix.

## Focused translate-changes scope audit

Read the full translate skill and i18n guidance. Audited this task delta: only repository permission
checks and test assertions changed. **No new UI copy, errors, validation wording, accessibility text,
message domains or catalog edits. No locales translated.** Existing authored statement bodies and
denial reasons remain organization content, not platform messages. Compile/package-manager and
non-English browser checks were not run under the source-only boundary; no native translation or
layout claim is made.

## Safety, inherited baseline and release

No browser, HTTP, saved-auth/CLI, runtime, SQL/admin, role/grant, fixture, vote/answer, provider,
worker, email, configuration, package-manager, commit, reset or unrelated formatting action occurred.
No private helper source, raw identity payload, command stderr, credential/config values or authored
reasons were printed. Check subprocess output was captured in memory; only allowlisted summaries
were emitted. No private helper artifact was created.

Inherited from parent, **not freshly queried**: Root5184 UP / Themis1 EN / grants0;103 conversations,
13 members; B7 opinions =2 Published /4 Denied /1 Draft. O-draft
`773445dc-595b-4ef5-ab2c-d40d0c644ab3` remains terminal Denied with unchanged body; the other five
originals and retained209-character long Draft are untouched. Active unanswered A/B cards remain
step2/step3; archived C and First2/Second0/blank0 remain untouched. QA membership and original active
ambassador assignment were not altered. Analysis dataset/OneShot proposal remains unapproved;
notifications were not consent. No runtime baseline verification is implied.

**All source/report ownership for this task is RELEASED.** No runtime/auth/browser lease was
acquired. No acceptance PASS was written. Parent owns independent source review and fresh reads.
