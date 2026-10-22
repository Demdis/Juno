# Development-local moderation provider: source handoff

## Exact owned files and delta

- `/Users/beowulf/code/demdis/juno/src/lib/server/statement-moderation-typesafe.ts`
  adds optional `DEV_ROUTES_ENABLED?: string`, an early three-line return of the existing
  `mockStatementModerationProvider`, and updates the resolution comment.
- `/Users/beowulf/code/demdis/juno/src/lib/server/statement-moderation-typesafe.test.mjs`
  adds four direct Node pure-source regression tests using the existing built-in-test style.
  Actual resolver, config, factory, defaults, and mock declarations are evaluated without
  importing the application or SDK. This is not full module/runtime integration coverage.
- `/Users/beowulf/code/demdis/juno/docs/development.md`
  adds one focused local-QA paragraph covering local mail, mock moderation, human review,
  and the limits of local AI evidence.
- `/Users/beowulf/code/demdis/juno/docs/reviews/2026-10-17/working/development-local-moderation-provider.md`
  is this evidence and ownership handoff.

No other files are owned or edited by this change. No matrix, mail, environment, UI, authorization,
repository, schema, migration, mock-classification, or production-policy edits. No commit created.

## Source review and policy gap

Previously, configured Typesafe credentials won before development fallback selection.
That allowed explicitly enabled local development-tool QA to select the HTTP provider.
The new gate is exactly `options.dev === true && env.DEV_ROUTES_ENABLED === 'true'`.
It returns the same existing mock object before Typesafe configuration is read.
Every other combination retains the original resolver statements and ordering unchanged.

Reviewed the actual request-bound organization source: it already passes the full platform env
and SvelteKit `dev` into this resolver. No new flag or environment-file edit is required.
Reviewed `createAdminStatement`: authorization remains enforced and insertion remains `draft`.
Reviewed `assessAndStoreStatementModeration`: it writes assessment/event data, not publication
status. Mock assessments remain advisory; human moderation is still required. Mock randomness
and existing deterministic question/spam branches are unchanged.

## Gates

| Development mode | Exact flag | Configured key | Resolution |
| --- | --- | --- | --- |
| true | `true` | any, including inaccessible getter | existing mock, no provider config reads |
| false | `true` | set | original configured provider |
| either | absent / `false` / `TRUE` | set | original configured provider |
| false | any | absent | manual / undefined |
| true | any | absent | existing mock |

## Executed checks

Node version: `v24.22.0`.

- `node --test src/lib/server/statement-moderation-typesafe.test.mjs`: **PASS**, 4 tests,
  0 failures. Final run duration 126.883084 ms. Node emitted its expected experimental
  `stripTypeScriptTypes` warning.
  - Explicit local gate returns the same mock; throwing getters prove key, URL, and model
    are not read. Actual mock assessment of a question returns `needs-review`, `question`,
    model `mock`; a throwing fetch sentinel records **zero fetch calls**.
  - Production + exact true flag still reads synthetic configured key and constructs the
    original factory result, not the mock. Its assessment is intentionally never called.
  - Missing/false/nonliteral flags preserve configured-provider precedence in both modes.
  - No-key production remains manual; no-key development returns the same mock.
- `node --check src/lib/server/statement-moderation-typesafe.ts`: **PASS** (syntax only).
- `node --check src/lib/server/statement-moderation-typesafe.test.mjs`: **PASS**.
- `git diff --check -- src/lib/server/statement-moderation-typesafe.ts docs/development.md`:
  **PASS**. Scoped tracked diff inspected after editing.

Existing Vitest suite, package-manager checks, full type checks, build, runtime/UI QA, and
external-provider integration: **UNEXECUTED** under this task's explicit boundaries.
Tests use synthetic configuration only. No credentials or environment files were read, no HTTP,
authentication, SQL, browser, package manager, real SDK import, or external fetch was performed.
There is **no proof of real AI quality or real provider functionality** from these local tests.
Intentional external-provider testing requires an appropriate explicitly configured environment
without development tools enabled, outside this change.

## Translation audit and release

Loaded the project translate skill and read `docs/i18n.md`; audited this change's scope.
Only technical development documentation, source comments/types/selection, and test fixtures
changed. No platform UI, accessibility copy, user-rendered errors, or organization-authored content
changed; no message domains or locales require updates. Localization/package commands were not
run, in accordance with the task restrictions. Concurrent unrelated translations are not owned
or certified here.

All source and documentation ownership listed above is released to the parent for review.
The parent controls release to fresh-draft 05/14 UI QA. This task created no statements and
performed no UI QA; it does not authorize concurrent QA to create statements before that release.
