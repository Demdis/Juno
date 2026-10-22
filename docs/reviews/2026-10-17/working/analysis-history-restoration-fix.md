# 08-D01 — bounded Analysis history restoration fix

## Disposition

SOURCE fix implemented with bounded owner-only Root5184 browser evidence. Independent source review
and separate postfix QA remain pending. This does **not** change the historical REALAPP08
**8 PASS / 2 FAIL / 2 BLOCKED** disposition, REALAPP07 **12 / 0 / 4**, acceptance matrix or tickets.
No analysis execution, Run submission, durable pending request, save, publication or new QA data.

Read AGENTS, development, frontend conventions, full absolute acceptance-08 report, acceptance-07
report, access control, conversation reports, logging, i18n, configured locales and translate skill.
Traced both owning pages, both independently authorized load/action boundaries, workspace helpers,
shared form and nested initial-state controls. No server/repository/worker boundary changed.

## Root cause: directly inspected versus inferred

The original report is the pre-fix runtime evidence: Back reached an actual intermediate URL without
a weight but submitted 3; Forward reached canonical 5 but continued submitting 3. Fresh canonical
GETs alone were **not** evidence that actual mounted `page.data` had changed.

Directly inspected installed SvelteKit source establishes the target mismatch:

- `node_modules/@sveltejs/kit/src/runtime/client/client.js:2504` (`pushState`) stores the loaded
  `page.url.href` in the entry's page-URL metadata, and changes browser history/state without changing
  that loaded URL.
- Its popstate handler around 2883 prefers that retained metadata URL to `location.href`, and its
  shallow path updates the current/page URL to that value.
- `_invalidate` around 425 derives its intent from `current.url`, not the address bar.
- The old form's restore handler cleared action data and called `invalidateAll()`. It therefore could
  reload the retained loaded configuration, rather than the address-bar history target. Its owner
  key used serialized workspace/action values, while nested/source/output controls only initialize
  from props. Unchanged/wrong loaded values could leave or recreate the wrong controls.
- Kit explicitly resets form action data on navigation, not invalidation (around 1395). A real
  targeted navigation therefore clears stale action configuration overrides without fabricating a
  successful action result.

This explains the observed 3/5 mismatch at the actual owning boundary. There was no pre-fix injected
runtime tracing of Kit internals; the exact internal value sequence is source-based inference
consistent with the historical browser evidence. Native browser persisted-control restoration was
**not proven** as a root cause, so no speculative autocomplete/autofill workaround was added.

## Design and races

The shared form still uses normal `?/run` plus unmodified `use:enhance` submission. Foreground
input/change/mutation notifications remain shallow configuration-only edits. They compare against
`location.href`, avoiding duplicate entries caused by a retained loaded `page.url`. No per-keystroke
navigation or URL-keyed remount was introduced. Existing output-only presentation invalidation is
unchanged; no run is scheduled by those events.

For same-path popstate, capture the explicit address-bar URL, gate interaction/submission, then use
`goto(target, { replaceState: true, invalidateAll: true, noScroll: true, state: page.state })` after
Svelte's tick. This is a normal authorized GET/load navigation, not a full document reload. It
replaces the current entry rather than appending entries or invoking a history loop.

Both Explore and run-adjust owners retain their serialized workspace/action keys and add a small
restoration identity counter. The form signals a completed restoration only if it survived the
navigation and is still handling the latest target. This forces reinitialization even if canonical
values equal the previous load but local controls have since been edited. Ordinary shallow typing
and unrelated same-valued reads do not increment this counter. The initially tried broader
workspace-reference key was narrowed to this explicit restoration signal before final verification.

A monotonically increasing local attempt number rejects superseded continuations; checks also reject
changed targets and disposed actions. Kit's own navigation tokens arbitrate in-flight navigations.
Old form observer/input continuations cannot push a draft while restoring or after disposal. Action
cleanup removes history, observer, input/change and capture-submit subscriptions.

During restoration the form is inert, Run is disabled, and a capture-phase submit guard prevents
submission before enhance can send stale FormData. On rejection, stale controls remain gated; another
history navigation can retry. No new UI/error copy, writable duplicate configuration, prop-copy
effect or custom debounce was added. Successful loads/remounts render canonical controls normally.

## Files changed by this task

All source paths below are under `/Users/beowulf/code/demdis/juno/`:

1. `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/_components/ExploratoryAnalysisForm.svelte`
2. `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/explore/+page.svelte`
3. `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/_components/ExploratoryAnalysisRun.svelte`
4. `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/_components/analysis-draft.svelte.spec.ts` — existing browser-mock expectation now checks explicit goto rather than invalidation.
5. `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/_components/analysis-history.test.mjs` — four small direct-source pure-mock tests, no SDK/config bootstrap.
6. This report at `/Users/beowulf/code/demdis/juno/docs/reviews/2026-10-17/working/analysis-history-restoration-fix.md`.

The accepted 07 card-output ordering/guard/props were not moved or modified. No worker, SQL,
repository, schema, role, auth source, generated file, locale message or unrelated CSS edits.
Existing shared-worktree changes were not reset/staged/committed.

## Checks: PASS versus UNEXECUTED

**PASS**

- Four pure-mock tests execute the actual extracted `preserveDraft` function: explicit actual target
  versus stale loaded page URL; pending-submit gating and suppressed writes; foreground shallow
  changes without duplicate entries; superseded/rejected restore handling and cleanup. Run directly
  with installed Node as `node '<absolute component directory>/analysis-history.test.mjs'`.
  These are mocks, **not browser, server, SDK or concurrency execution tests**. Initial fixture
  expectation incorrectly omitted URL encoding; corrected, then final result 4/4.
- Direct Svelte compiler validation of all three changed Svelte files.
- Installed ESLint directly on all five changed source/test files: exit 0.
- Installed Prettier directly on those files; final focused check passes.
- `git diff --check`; bounded preimage comparisons of the three Svelte files.
- Translate-skill audit of this task's diff and referenced control surfaces: no new/changed visible,
  accessibility, validation, error or metadata copy. Existing Paraglide calls unchanged. Configured
  locales en/cs/sk/pl/hu/uk; no message domain changes or organization-authored content translated.

**Actual owner-only normal application browser checks (not acceptance recounts)**

Used installed Node24.22 with `--import tsx scripts/dev-cli.ts` directly, normal saved auth/browser/
logs only; no package manager, shell dev-cli wrapper, alternate SDK or browser stack. Reused the
original privately captured actual four-field URL only after auditing its containing helper and
extracting it privately. No identity switch or grant was needed.

Final settled captures on the final callback-based source:

- Original source + answer condition + weight 3 + output restored through ordinary navigation.
- Normal input clear/fill to 5; waited for actual URL state rather than a fixed sleep. Typing retains
  the focused weight control. This deliberately retains a valid intermediate no-weight entry.
- **Two Back/Forward cycles**: Back removes the weight control/entry and matches the actual no-weight
  target; Forward restores 5. Exact submitted FormData equals each actual URL's fields, excluding
  only the workspace marker. Source, answer condition and output selection equal the original three
  fields on every capture. Form is no longer inert when settled.
- Direct ordinary history traversal by two entries returns to original 3, whose values equal the
  previously loaded workspace; controls/submitted FormData restore to 3. This specifically covers
  the equal-values remount case.
- History length remains **4** across those settled cycle/jump captures: restoration adds no entries.
- Final bare Explore URL has no parameters, empty submitted form, canonical configuration `{}`,
  output count 0 and run-history count 0; document language en; normal `/__dev/users` GET 200.
- Bounded normal logs from entry auth-status capture through final close: **65 records, 0 Explore
  POSTs, 0 observed warn/error/fatal and 0 HTTP500+**. This is not a global queue/database inventory.

Earlier exploratory captures are retained but excluded from settled conclusions: an immediate
post-fill capture preceded the asynchronous shallow update; a premature two-entry traversal in a
fresh browser reached a page without the Run form and its evaluation failed. Subsequent final-source
checks explicitly waited for the actual URL/form condition through the normal browser CLI. No raw
CLI error or output fallback was printed. Initial broader-key captures also passed but are not the
final-source evidence above.

**UNEXECUTED / remaining**

- Existing Vitest browser suite (including the updated mock test), global type check/full unit suite,
  build/full verification, SDK/bootstrap tests and E2E: not run under this bounded source-only policy.
- Runtime stale *failed action* override test: no owner Run may be submitted to manufacture that
  state. Navigation's action reset is source-verified; independent review should check this path.
- Run-adjust actual runtime: no trusted same-B run exists, and none was created. Both owners are
  source-updated; populated-result behavior remains pending approved data/execution.
- Non-English browser switching/compile was not run: no copy changed and final auth must remain EN.
- No real execution, overlapping runs, result association, Save or worker readiness claim. Original
  independent insufficient-data/local-execution approval gaps remain unchanged.

## Private evidence, preservation and release

Private artifacts are only in **`/Users/beowulf/code/demdis/juno/.dev/analysis-history-fix/`**, directory
0700. All normal CLI stdout **and stderr** were captured into 0600 files at creation by the private
normal-CLI wrapper under umask077; public summaries expose only booleans/counts/status. Final mode
audit passes. Raw URLs, form values, canonical payloads, auth status and logs must not be published.

- `form.preimage.svelte`, `explore.preimage.svelte`, `run.preimage.svelte`: source preimages.
- `settled-five-state.*`, `settled-back-{1,2}-state.*`, `settled-forward-{1,2}-state.*`,
  `settled-equal-state.*` and corresponding normal CLI waits: final-source evidence.
- `end-state.*`, `end-auth.*`, `end-close.*`, `end-logs.*`: final baseline/auth/browser/service checks.
- `summary.json`: allowlisted comparisons and counts; `final-lint.*`: focused lint capture.
- Original historical 08 artifacts remain untouched in `.dev/acceptance-sequential-08/`.

Only local URL/configuration controls and normal reads were used. No new conversation, opinion,
question, answer, vote, source, setting, membership, role, grant, assignment, report or job was
requested. The preserved B/C/QA05/actor/scoped-participant inventories were not re-mutated or
re-counted through SQL/admin APIs. Their historical exact-row proofs remain in 08. Normal read/view
state may persist; this is **not** a claim of globally unchanged database rows.

Final saved owner is the same Themis1 identity as entry (verified private auth-status equality),
English; grants 0 were inherited and never touched. Browser **CLOSED**, Root5184 **UP** (200).
**ALL source/documentation/browser/auth/CLI leases RELEASED.** Parent may now delegate independent
review and separate authorized postfix QA. No acceptance/matrix/ticket PASS promotion was made.
