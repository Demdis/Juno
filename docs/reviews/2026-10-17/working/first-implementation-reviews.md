# Settings and terminology implementation reviews

Workflow: `wf_3fd31e63e8ee`. Historical agent outputs below; the coordinator resolves false positives and
owns the actual implementation scope. Some challengers mistakenly sought Linear issues instead of
reading local ticket files; ignore those claims of missing ticket requirements.

## Agent stage 0

## Findings

1. **P2 — Canonical refresh does not reconcile the editable form state.**  
   **File:** `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/+page.svelte:32–41`  
   `update({ reset: false })` refreshes `data`, but `title`, description, switches, and other editor state are initialized with `untrack` and never adopt the successful server result.  
   **Repro:** Enter a title with leading/trailing spaces and save. The action trims it before persistence (`settings/+page.server.ts`), but the input retains the untrimmed text while the success toast appears. Reloading changes the displayed value. This misses ticket 15’s requirement that stored and displayed state match after saving. The new test cannot detect this because its refresh double supplies exactly the submitted values rather than server-normalized values. Reconcile successful canonical values explicitly, while retaining input on failures.

2. **P2 — Disabling the entire form reset leaves a successful cover upload armed for subsequent saves.**  
   **File:** `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/+page.svelte:32`  
   **Related:** `src/lib/components/cover-image-upload.svelte:34–36, 76–78`  
   **Repro:** Select a valid cover, save successfully, then save again without changes. The uploader retains both its file selection and `coverImageAction=upload`. Each subsequent save uploads the same file again; `resolveConversationCoverImage` generates a new UUID/path and the action deletes the previous managed object. Thus an unchanged save still changes persisted cover identity and depends on another storage upload. Preserve normal field values, but clear the successful upload’s transient file/intent and display the canonical cover. Do not clear them after a failed save.

3. **P3 — Slovak terminology replacement introduces incorrect case agreement.**  
   **File:** `messages/conversation/admin-reports/sk.json:23`  
   **Repro:** Open the Slovak analysis view displaying `conversation_admin_analysis_results_description`. It now ends with “pri každom analyzovanom **názoru**.” The preposition and modifiers require locative singular: “pri každom analyzovanom **názore**.” This is an introduced inflection error, not a terminology preference.

## Verification and gaps

- Focused test executed: `settings/settings-repeat-save.svelte.spec.ts` — **2 tests passed**.
- Reviewed the actual unstaged settings diff, new tests, action, canonical layout load, custom controls, cover storage handling, and toast integration.
- The root layout mounts the existing Sonner toaster; its dependency supplies polite live-region semantics. Actual assistive-technology announcement was not exercised.
- The new tests mock both enhancement and toast delivery. They do **not** verify real server persistence/reload, normalization, cover uploads, language/access selectors, Markdown fields, custom voting labels/icons, or all four switches.
- No-JavaScript success feedback has a `<noscript>` fallback. Actual no-JavaScript submission and failed-save input preservation remain unverified; the action returns only a message on validation failure, not submitted field values.
- No remaining `výrok`/`Výrok` matches were found in Slovak message files. No organization-authored content changes were identified in the terminology diff.
- No application browser/auth state was changed; no broad suite was run.

## Agent stage 1

## Finding

- **P3 — Incorrect Slovak locative introduced in report description**
  - **File:** `messages/conversation/admin-reports/sk.json:23`
  - **Message:** `conversation_admin_analysis_results_description`
  - **Repro:** Select Slovak and open a conversation’s admin report with analysis results. The “Skupiny a názory” section renders “…pri každom analyzovanom **názoru**.”
  - **Issue:** `pri` requires locative singular: “…pri každom analyzovanom **názore**.” `názoru` is genitive/dative singular. This directly misses ticket 06’s requirement for grammatically appropriate inflection.
  - **Consumer verified:** `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/+page.svelte:311`.

## Verification and gaps

- Reviewed the actual unstaged changes across all 12 owned Slovak message files and the untracked `docs/reviews/2026-10-17/working/terminology-progress.md`.
- Independently confirmed 112 changed message IDs, unchanged keys/placeholder structure against `HEAD`, and passing scoped `git diff --check`.
- No remaining `výrok`/`vyrok` matches in Slovak message files. Matches in inspected Svelte/TypeScript source were test fixture content, not platform chrome.
- No additional actionable terminology findings. Other changed inflections, agreement and plural variants inspected were appropriate.
- Settings changes and the repeat-save test were inspected as surrounding context, not treated as owned terminology changes. The test mocks enhancement and toast delivery, exercises title/description plus one switch, and does **not** establish coverage for all native/custom fields, actual canonical normalization, no-JavaScript submission or toast accessibility.
- No browser/auth changes, runtime verification, broad checks or test-suite runs performed. The progress note’s reported compile and smoke-test results were not independently rerun.

## Agent stage 2

- **Confirmed, actionable — P3:** `messages/conversation/admin-reports/sk.json:23`, `conversation_admin_analysis_results_description` uses **„pri každom analyzovanom názoru“**. In Slovak, _pri_ takes the locative here; use **„pri každom analyzovanom názore“**. The message is consumed on the admin report page at `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/+page.svelte:311`.

**Verification still missing:** The ticket path supplied in the request does not exist at that path, so I could not compare the change directly with the ticket. The progress note reports compile, focused audit/smoke-check, formatting, and whitespace-check results, but they were not independently rerun here. No browser/runtime or broader checks were run.

## Agent stage 3

1. **P2 — Confirmed: successful saves do not reconcile the editable form with canonical server values.** The enhanced submit callback calls `update({ reset: false })` and only shows a toast; the bound fields are initialized with `untrack` and have no success-time reconciliation. The server trims `title` and `description` before persistence. Thus a successful save can leave the input showing text that differs from the stored value. The new repeat-save test refreshes with exactly the submitted values, so it does not exercise normalization.

2. **P2 — Confirmed: a successful cover upload remains armed for later saves.** `CoverImageUpload` keeps its `action` as `upload` and its file input populated after submission. The page does not clear that transient state on success. The server resolves the upload on every save, so saving again without changes can upload the same file again and generate a new managed cover identity. Clearing or reconciling this state only after success would avoid the repeat upload while preserving it after failure.

3. **P3 — Confirmed: Slovak case agreement error.** `messages/conversation/admin-reports/sk.json:23` ends the phrase with “pri každom analyzovanom názoru”; the cited locative form is “pri každom analyzovanom názore.”

**Verification still missing:** Real server persistence/reload and normalized-value reconciliation; cover upload behavior across repeated saves and failure; actual no-JavaScript success and failed-save preservation; coverage of language/access selectors, Markdown fields, custom voting labels/icons, and all four switches. The reported test’s mocked refresh and enhancement do not verify those paths.
