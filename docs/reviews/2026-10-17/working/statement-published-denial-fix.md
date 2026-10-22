# REALAPP14 — bounded published-denial source fix

**Source-only handoff. Not live acceptance. REALAPP14 remains 0 PASS / 1 FAIL / 3 BLOCKED.**
The canonical `acceptance-14-moderation-layout.md`, matrix and tickets were not changed.
No browser, HTTP, saved-auth/CLI, SQL, database client connection, provider, worker, queue,
application fixture, configuration secret, package-manager command, bootstrap, new app stack,
commit or reset was used. The existing running Root application was not exercised.

## Product boundary

Read Root AGENTS, development, access control, frontend conventions, conversation administration,
the complete translate skill and i18n guidance, the full canonical14 report, and the relevant
moderation-history specification. The agreed product transitions are exactly pending → published,
pending → denied and published → denied. Existing storage/API names `draft`, `published`,
`rejected`, `archived` remain unchanged. Denied resurrection, published approval, draft reset,
archived moderation and arbitrary body editing were not added.

## Exact files changed in this task

All paths are under `/Users/beowulf/code/demdis/juno/`; unrelated pre-existing work was retained.

1. `/Users/beowulf/code/demdis/juno/src/lib/server/repositories/organizations.ts`
   — only the existing `moderateStatement` method: optional expected-status precondition,
   allowed-transition guards, canonical rejection snapshot, conditional status/revision predicate,
   and source-row lock in the existing conditional event insert/batch.
2. `/Users/beowulf/code/demdis/juno/src/lib/server/organization-events.ts`
   — only rejected-event `statement.statusBefore` expands from `draft` to `draft | published`.
3. `/Users/beowulf/code/demdis/juno/src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/statement-moderation.server.ts`
   — schema validates/defaults `expectedStatus` and passes it to the owning repository.
4. `/Users/beowulf/code/demdis/juno/src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/statement-moderation-controls.svelte`
   — shared list/detail controls send the rendered status; published exposes only Deny;
   draft retains Confirm/Deny. Required comment, busy gating, labels and existing form remain.
5. `/Users/beowulf/code/demdis/juno/src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/[statementId]/+page.svelte`
   — permits the same shared moderation card on published detail, still permission-gated.
6. `/Users/beowulf/code/demdis/juno/src/lib/server/repositories/statement-published-denial.test.mjs`
   — direct Node regression tests importing the actual repository, actual ACL and command module;
   unused services and request repositories are module-mocked, queries execute only in memory.
7. `/Users/beowulf/code/demdis/juno/src/lib/server/repositories/statement-moderation-history.spec.ts`
   — retains the original18 SQL cases; adds2 real-PG cases for explicit published denial with
   preserved history/votes and concurrent published denials. Existing default/stale checks remain;
   archived refusals also cover explicit published preconditions. **All20 SQL cases UNEXECUTED.**
8. `/Users/beowulf/code/demdis/juno/src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/statement-moderation.server.spec.ts`
   — updates expected repository arguments and adds schema/default/explicit-published tests.
   **Vitest execution UNEXECUTED**, separately covered in part by direct Node tests.
9. `/Users/beowulf/code/demdis/juno/docs/reviews/2026-10-17/working/statement-published-denial-fix.md`
   — this handoff.

## Preconditions, authorization and guard matrix

Repository input now has `expectedStatus?: 'draft' | 'published'`, defaulting to `draft`.
The strict command schema accepts the same optional field and outputs its default `draft`.
This is an untrusted **current-state precondition**, never authority or a client-selected next card.
Server-resolved organization/conversation IDs, request-bound `statement:moderate`, canonical row
state and the existing decision determine whether a write is permitted. Authorization still runs
before reads or mutation, even for invalid requests.

| Canonical before | Target draft | Target published                    | Target rejected                                   |
| ---------------- | ------------ | ----------------------------------- | ------------------------------------------------- |
| draft            | refused      | allowed with expected draft/default | allowed with expected draft/default               |
| published        | refused      | refused                             | allowed **only** with explicit expected published |
| rejected         | refused      | refused                             | refused                                           |

Archived refuses every decision with either supported precondition. Unsupported expected states
are rejected by the schema and repository guards. A stale draft Deny arriving after approval is
refused with both omitted/default and explicit draft expectedStatus. Conversely, expected published
cannot deny a still-draft row. Missing scope/id, empty/whitespace denial metadata and stale revisions
produce no event/update. The unchanged undefined → existing409 command contract remains.

List and detail both use the same component and remote command. The component narrows the rendered
status before submitting and blocks published Confirm locally. Rejected/archived/read-only views
have no mutation controls. The command still fetches canonical statement state after success and
invalidates the existing eligibility live topic; the UI still uses normal invalidation to reload.
Overview queue actions were traced and deliberately left unchanged: absent expectedStatus keeps
both overview approval and denial pending-only, including stale queue requests.

## Atomic history and race handling

The initial read is scoped by trusted organization, conversation, statement and exact expected status.
The shared conditional predicate compares that observed canonical status **and updatedAt**, plus all
three scope keys, in both INSERT-event SELECT and UPDATE in the same existing batch.
`unchangedDraft` is now `unchangedStatement`.

The organization client uses `executeAtomicBatch` to execute the batch in a PostgreSQL transaction.
Conditional predicates alone do not serialize two event INSERT SELECTs: both could otherwise select
an old row before either UPDATE. The event source SELECT therefore now uses `FOR UPDATE` on the
statement row. This preserves batch/rollback ownership while intending to make a competing reviewer
wait and recheck status/revision before appending. The direct test checks the generated locking SQL,
scope predicates and simulated CAS results; **it does not prove actual PostgreSQL lock scheduling,
rollback, deadlock behavior or append-only enforcement**. The new concurrent SQL case is deliberately
UNEXECUTED, not a claimed race-proof result. No change was made to the shared transaction executor.

Rejected events snapshot canonical `statusBefore` (draft or published), original body and previous
reason/type, as well as the new reason/type, trusted actor and moderation time. Approved-event before
remains strictly draft. No broad event-data/string/any widening, event-policy changes, migration or
history-reader fallback was added; the inspected readers impose no draft-only rejection parser.
Existing submitted/AI/approval events remain append-only. The UPDATE does not change body or votes;
no vote, receipt or invalidation-ledger deletion/update was added.

Participant repository source already filters normal voting eligibility to published, or draft plus
published when pending visibility is enabled: rejected is excluded in both cases. Existing exact
receipt recognition occurs before current-card eligibility checks. Those paths were not changed.
These are source/query checks, **not current mounted voting, accepted-vote replay or PG preservation
proof**. The real-PG snapshots cover preservation when a separately authorized executor runs them.

## Focused translate-changes audit

Audited only this task's surfaces: shared controls, inventory/detail wrappers, command validation,
existing409/error messages and canonical response, and overview's still-pending queue boundary.
Existing Deny/reason/history/cancel/success/error messages are status-neutral; pending labels apply
to actual pending status or the unchanged queue, not a blanket moderation restriction. No stale
“only pending can be moderated” UI claim was found. Existing errors were preserved. No new raw error
string is rendered. No English copy or catalog edits were needed, so no translation churn, new domain
or Paraglide generation was necessary. Existing `conversation/admin-moderation` keys/placeholders
match all configured locales **en/cs/sk/pl/hu/uk**, verified in the direct test. This is not native
translation review or non-English browser/layout acceptance. Organization-authored wording/reasons
remain content, not new Paraglide messages.

## Checks actually executed

- Installed **Node24.22.0**, direct `node --test
src/lib/server/repositories/statement-published-denial.test.mjs`: **23 PASS /0 FAIL /0 SKIP**.
  Covers all9 transition pairs, legacy/default draft behavior, explicit published denial,
  terminal/archived refusal, stale expected status, revision conflict, simulated two-request CAS,
  actual ACL with fake upstream role/grant inputs, scoped SQL predicates, canonical event payload,
  no vote SQL, strict command schema, canonical response/eligibility invalidation, and locale parity.
- The same direct suite uses the installed Svelte compiler to compile shared controls and detail
  for the server target. UI guard checks are source/compiler checks, **not SSR interaction or realApp**.
- Installed TypeScript API, noEmit with existing tsconfig, focused diagnostics in the5 changed TS
  files (repository, event type, command, command spec, history spec): **0 diagnostics**.
  Dependency diagnostics were filtered out; this is not root `check` or Svelte typecheck acceptance.
- Installed direct Prettier CLI: **all8 changed source/test files pass**.
- Scoped `git diff --check` for the changed tracked files: **pass**. New files are covered by Prettier.
- An initial direct-test import used an incorrect relative root and failed ENOENT before tests;
  the root was corrected and subsequent final23-test run passed. No app/SQL action resulted.

**UNEXECUTED:** original18 SQL history tests plus2 added SQL tests; Vitest command and existing SSR
suites; root check/test/full build/E2E; browser/HTTP/auth permission replay; live list approval →
detail denial; non-English geometry/keyboard tests; mounted eligibility/receipt replay and ledger
preservation. These were prohibited or require separate permission/owned database execution.
No package manager, Vite, real provider or fixture bootstrap was used to work around those limits.

## Parent handoff and release

Parent owns the separate live14 retest: normal List approval of O-draft, then normal Detail denial,
final Denied (not reapproved), with bounded history/vote-preservation evidence and its limitations.
O-draft `773445dc-595b-4ef5-ab2c-d40d0c644ab3` was not consumed here. No application data was touched;
the supplied baseline remains an inherited baseline, not a newly queried assertion:6 opinions
(2 published /3 denied /1 draft),103 conversations,13 members, grants0, Themis/EN, A/B active and
unanswered, archived C/two answers unchanged. No optional long fixture was created. Analysis dataset
and OneShot approvals remain unanswered; notifications were not consent.

**All source/catalog/document ownership for this task is RELEASED.** No runtime/auth/CLI lease was
acquired. No root-level working artifact or acceptance PASS was written. Shared unrelated changes
remain intact; no staging or commit was performed.
