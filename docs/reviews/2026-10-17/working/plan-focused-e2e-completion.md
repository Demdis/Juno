# Focused completion and browser acceptance

## User direction

Continue the remaining review tasks and add focused end-to-end tests with deterministic setup, without requiring real email delivery or other external-provider calls. This expands the preceding source-only phase; it does not authorize a release or changes to shared application data.

## Acceptance contract

For each bounded flow:

1. Establish the documented behavior and the owning server/repository boundaries.
2. Implement the missing behavior, preserving previously verified slices.
3. Run focused unit/integration checks.
4. Exercise the actual browser-to-application workflow against isolated test state.
5. Verify persistence, reload/reopen behavior and relevant authorization failures.
6. Obtain independent verification before moving to the next implementation slice.

Mock or fixture the prerequisites and external services, not the mutations or outputs being accepted. A browser test that intercepts the report API and supplies a successful response is UI contract coverage, not proof that report creation or persistence works.

A completed analysis may be supplied as a fixture for a report-creation test. Such a test can prove report creation, saved configuration and subsequent viewing, but must not be described as proof of analysis execution. Analysis execution needs its own acceptance path through the actual worker logic, with external model/provider boundaries replaced deterministically where appropriate.

## Isolation and safety

- Use project-owned, normal test tooling; do not revive the historical private SDK/native-budget isolation harnesses.
- Test resources must be demonstrably owned and disposable. Do not reuse shared database state or the existing development runtime.
- No real email, external model/provider calls, real-user invitations or deployed-environment acceptance.
- Do not load or modify saved development authentication/browser state.
- Do not commit, deploy or regenerate the shared migration artifacts as incidental setup.
- Keep captures and all command output private with restrictive modes from creation. Report only bounded technical findings and results; retain all previously recorded process deviations.

## Current state

The preceding 16/17/22 source-only bundle remains independently code-verified with its recorded historical test and process concerns. It is not retroactively promoted to runtime or full-ticket acceptance.

Targeted research is complete. Existing Playwright uses an application server and embed host, but its global setup opens externally supplied PostgreSQL connections, applies development/embed fixtures and has no owned-resource teardown. The existing package wrapper also runs local migrations through configuration loading. It must not be invoked unchanged against inherited settings.

The first implementation slice is therefore the owning Playwright isolation boundary: a project-owned disposable-resource controller, fail-closed configuration and global setup, exact matching application/fixture connections, private artifacts and ownership-checked cleanup. Implementation and memory-only guard tests are authorized first; actual resource startup follows independent safety review. The completed author implementation has 104 passing memory-only safety tests across five specs, scoped lint/format passes and a project typecheck with zero errors/four existing warnings. It removes the blind local-migration wrapper and implements private leases/receipts, local-daemon/image guards, process/signal cleanup, isolated child environments and a read-only proof of both actual application Hyperdrive bindings. Test-mode Vite/SvelteKit dotenv isolation and exclusion of the Sentry plugin factory are implemented; non-test configuration AST is preserved. Independent safety review concluded READY_FOR_OWNED_SMOKE with no concrete safety defect. It independently passed the 104 scoped tests and one ordinary whole-unit run: 1309 passed/84 skipped, without retry. Source scope is 163 paths: 146 preserved prior paths plus 17 infrastructure paths. Memory/component tests are not E2E coverage.

Parent has now authorized exactly one normal focused authentication E2E smoke through the reviewed controller, using fresh owned local PostgreSQL resources, unchanged candidate migrations and synthetic fixtures, a private test-mode application server, actual application authentication and exact-owned cleanup. No shared database, saved development authentication, real email/provider/worker job, commit or deployment is included. Retry count must be zero; failure stops the run after safe cleanup rather than causing guard relaxation or an alternate harness. The first smoke preflight stopped before controller/resource invocation: PREFLIGHT_BROWSER_EXECUTABLE_UNAVAILABLE. Private HOME hid the existing Chromium cache, and the strict environment allowlist did not support a cache-path override. Actual counts are zero E2E attempts/cases/retries and zero containers/databases/builds/servers/browsers; cleanup was unnecessary. The next bounded fix adds validated read-only standard PLAYWRIGHT_BROWSERS_PATH support while retaining private HOME and every database/ownership guard. It does not install a browser, change SDK revisions or copy/link dependencies. The normal full-Chromium channel may be selected to align actual launch with the public executable-path preflight. A reviewed fix and a fresh authorization are required before the first actual smoke attempt. No report feature or worker behavior is being mocked away.

The initial implementation capture omitted untracked paths. A recovered comparison against the earlier immutable full-146 verification manifest confirms 146/146 prior source paths and 9/9 frozen Root schema/migration paths match; this is not presented as a complete first capture. Candidate HEAD/index/entry serialization match. Root HEAD matches, but 16 Root index entries and a change to `flow/card-form.svelte.spec.ts` were observed during the authoring interval; attribution is unknown. These changes are not to be reset, reformatted or attributed to another actor without evidence. The independent reviewer preserved current Root state during its scoped-test interval; Root HEAD/index changed concurrently during the later whole-unit interval, so it explicitly does not claim global Root preservation. Parent’s edits to this working plan are known and distinct from the still-unattributed staging/source changes. No Root state was reset. The owned-smoke executor will record its own current before/after interval without inventing actor attribution.

Read-only local prerequisite checks found an available Docker daemon, a cached standard PostgreSQL 18 image and native PostgreSQL tools. No container, database or server was started by those checks; no image pull or installation is needed for the proposed container path.

The first functional acceptance slice is ticket 09: create and reload a named report from a deterministic completed-analysis fixture, exercising real server/repository persistence and access denial. The existing retained-run result page can host the bounded save dialog; importing the complete Root workspace is unnecessary. Exact paths and fixture dependencies are recorded in `plan-09-report-creation-e2e.md`.

Saving copies the successful run’s frozen configuration and queues a report-specific analysis; it does not publish the exploratory result directly. Therefore the first test must assert the truthful pending state, persisted name/configuration/hash, stable locator, report/revision/event cardinality and private-access denial. It must not claim a ready saved-report result. Local artifact content and relational projections can be supplied as setup without R2. The candidate-specific reader, serializer, exact UTF-8 hashing, projection-count mappings, lineage, retention and timestamp contracts are now documented in `plan-09-report-creation-e2e.md`. A new typed setup builder is required, with whole-graph validation before inserts and owned-only transactional insertion/readback. The explicit-result reader requires ready state plus validation/projection timestamps but does not validate the complete artifact document, so the fixture must not exploit that omission with empty content. Root’s differing `persist.py` cannot substitute for the candidate’s producer contract; the artifact-insert helper still needs targeted confirmation during implementation. Seeded completion is setup, not worker execution evidence. Real worker execution with external providers stubbed, followed by completed-report viewing, is a later separately verified flow required for full lifecycle acceptance.

Tickets 11 and 21 retain genuine product decisions about report population/denominators and rolling versus frozen publication. Work independent of those choices can continue; they must not be silently decided by a test fixture.


## Current checkpoint after tool-resolution review

The final tool-resolution source and 152 memory cases independently pass. Candidate remains the same 163-path set, with 146 protected feature files and nine frozen schema/migration references preserved. The private formatter evidence nevertheless confirms an automatically attempted pnpm install subprocess before abort; completed installation/repair and historical dependency non-mutation are unknown. The earlier no-install claim is withdrawn and the incident remains OPEN.

No further controller invocation was authorized by that review. Cumulative controller invocations are two; actual application cases, retries, containers, databases, migrations, application builds/servers and browser launches remain zero. A bounded read-only investigation now identifies the supported forward no-install control and prospective dependency baseline. Neither a new baseline nor green tests will be presented as historical proof. No dependency repair, source rollback, shared-data action, commit or deployment is authorized. Report09 implementation remains after actual owned smoke acceptance.
