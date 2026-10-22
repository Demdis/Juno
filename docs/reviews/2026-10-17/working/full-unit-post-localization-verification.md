# Complete post-localization unit / integration verification

## Result: FAIL — complete current snapshot executed once

Executed **2026-10-18 13:12:02–13:21:57 UTC** (review directory intentionally dated 2026-10-17). The complete Vitest run exited **1**; no focused rerun or full-suite retry followed. Vitest reported **516.71s**. Command launch/exit was 13:12:35.902–13:21:55.559 UTC.

| Scope | Files | Passed tests | Failed tests | Skipped / pending / todo |
| --- | ---: | ---: | ---: | ---: |
| Complete default Vitest suite | 176 | 1,040 | 1 | 0 |
| Server project | 140 | 942 | 0 | 0 |
| Chromium client project | 36 | 98 | 1 | 0 |
| Actual PostgreSQL-backed subset, included in server totals | 20 | 100 | 0 | 0 |

**175 files passed, 1 failed.** JSON's 377 nested suites (375 passed, 2 failed) are describe-suite counts, not file counts. No test selectors, added exclusions, skips, retries, timeout overrides, source repairs, or assertion changes were used. Scheduling flags were `--maxWorkers 1 --no-file-parallelism`; existing project configuration and default timeouts, including Chromium's 15-second test timeout, were unchanged. This is an observed complete integrated **FAIL**, not a pass inferred from focused checks.

## Retained failure

File: `src/routes/(account)/account/invitations/[invitationId]/invitation-consent.svelte.spec.ts:22`.

Test: **organization invitation consent screen > names the intended organization and role and requires explicit acceptance or rejection**.

The assertion uses `page.getByText('Test organization', { exact: true })`. Vitest reports **Cannot find element with locator**, caused by **Matcher did not succeed in time** (17,879ms reported test duration). Its retained DOM shows:

> You are invited to join Test organization with the role: Participant (no administration access).

Thus the organization name is present inside the full paragraph, not as a standalone exact-text element. The full DOM also shows the accept/reject forms and buttons. The first failed assertion prevents the remaining assertions in this test from being certified. The other two invitation-consent tests passed. This is an exact-locator/rendered-copy mismatch evidenced by this run, not one of the historical nine generic 15-second timeouts. No repair or speculative exemption was applied.

Screenshot retained at the artifact directory's:

`workspace/src/routes/(account)/account/invitations/[invitationId]/__screenshots__/invitation-consent.svelte.spec.ts/organization-invitation-consent-screen-names-the-intended-organization-and-role-and-requires-explicit-acceptance-or-rejection-1.png`

SHA-256: `26b25a0ef28720991bd1b96d76d561206d8e3f079e398dd1bbd82ed5f954deef` (26,524 bytes). Full failure message/DOM is in `vitest-results.json` and `vitest.log`; `failure-artifacts.json` indexes the screenshot. No later run overwrote it.

Other retained diagnostics include Vite SSR `wrapDynamicImport` evaluation errors and Svelte sidebar-language `derived_inert` warnings. They are not silently discarded or asserted to explain the invitation failure. No worker-termination failure is reported in this run's log.

## Exact tested source and consistency

- Git HEAD: `15daacbb5e973af9bec81a4814aba90e7c93c474`; this is a **dirty working-tree snapshot**, not HEAD-only source.
- UUID: `28178718-0b82-4214-8b4e-6f91d5ef32ca`.
- **1,241 files**; snapshot SHA-256: `311f0fc843ffe7843a8513dc8ceff2424ad489b7add2153e6d312e5082012879`.
- Digest definition: SHA-256 of sorted `relativePath + NUL + contentSHA256 + LF` records.
- Source inventory: deduplicated `git ls-files -c -o --exclude-standard -z`; modified tracked and nonignored untracked source, tests, messages, settings, fixtures, and migrations included.
- Private artifact directory: `.dev/full-unit-post-localization-28178718-0b82-4214-8b4e-6f91d5ef32ca/`; private copy in `workspace/`.
- `source-before.json`, `snapshot.json`, and `source-after-capture.json` are identical: every copied byte matched both shared-tree reads. Nothing was recopied after capture.
- `source-after-run.json` shows one changed pre-existing shared input: `docs/reviews/2026-10-17/working/worker-format-provenance.md`. It is review documentation, not tested application/dependency input. No captured application, test, messages, settings, fixture, or migration input changed.
- `private-after-run.json` shows only the documented private safety-config exceptions: `vite.config.ts` changed for private cache; `wrangler.jsonc` rewritten then removed for credential cleanup. All other manifest-listed private inputs are unchanged.
- Refreshed post-run selected-file inventory has **zero newly selected or removed Vitest files**. A final shared-tree audit at 13:24:51 UTC also found zero changed production/test/configuration inputs and only two added review documents (the E2E safety review and this report); intentionally excluded secret-example filenames are separately identified in `final-shared-tree-audit.json`.
- `analysis.json` reconciles **176 expected = 176 collected = 176 executed**, with no missing or extra paths. **53 selected files were nonignored untracked files**, all executed. Full untracked inventory and selected paths are retained.
- Remaining E2E producer's `*.guard-test.ts` files do not match Vitest's `*.{test,spec}.{js,ts}` includes. No guards were selected. A source search found no E2E harness imports in `src` or selected scripts specs; the selected `scripts/dev-cli.spec.ts` imports `dev-cli`, whose local dependencies are `dev-cli-components` and `dev-cli-sql`, not the E2E harness. No in-flight selected guard dependency was used.

This verifies the exact post-localization snapshot above. The historical 172-file / 997-test run (987 passed, 10 failed) remains historical and is not overwritten by this result. Here the participant provenance file passed all **4** tests (including committed-answer replay), and current settings repeat-save passed all **8** tests. Historical nine Chromium timeout test cases also passed in this run; that does not turn the current single failure into a pass.

## Isolation, fresh databases, and cleanup

Read `AGENTS.md`, `docs/development.md`, the historical full-unit report, and private full-unit / idempotency / Chromium-triage driver patterns before preparing the new driver.

No HEAD archive, root checks/build, root i18n generation, shared `.svelte-kit`, E2E runtime, saved authentication, or shared browser was used. Copy exclusions included `.git`, `.dev`, `.svelte-kit`, `node_modules`, `videos`, `.wrangler`, `.env*`, and `.dev.vars*`; ignored generated Paraglide was not copied. Installed `node_modules` alone was symlinked. Private Vite `cacheDir: '.unit-vite-cache'` and `--configLoader runner` prevent use of the root default `node_modules/.vite` and bundled-config output.

Child environment was allowlisted (PATH/SystemRoot/TMPDIR where present, private HOME, CI, NODE_ENV=test, explicit two database URLs, random test-only auth secret, dev-route flag, metrics opt-out, installed Chromium cache path). No inherited provider/service credentials. The root `.dev.vars` was read internally only to obtain the loopback maintenance connection; its contents were neither copied nor printed. Database URLs are not in the SQL/environment proof artifacts.

Both explicit DSNs use literal **127.0.0.1** and fresh UUID names. Both private Hyperdrive fallback bindings were rewritten to these same owned targets. Private Wrangler staging/vars/services/queue/observability configuration was removed; R2 was local-only. The private 0600 `.dev.vars` contained only owned test database URLs and test-only settings.

| Owned database | OID at creation | Final state |
| --- | ---: | --- |
| `juno_unit_281787180b8242148b4e6f91d5ef32ca_control` | 130980 | Dropped |
| `juno_unit_281787180b8242148b4e6f91d5ef32ca_organization` | 131267 | Dropped |

For each database: checked absence, exclusively created a 0600 ownership-intent file (`flag: wx`), executed successful atomic SQL `CREATE DATABASE ... TEMPLATE template0`, recorded OID/owner and database comment `juno-unit-owner:<UUID>`, and queried `current_database()` before migrations. Before fixtures, independently queried the current database and ownership comment again. Only normal current Drizzle migrations and the private copies of `fixtures/{control,organization}/development-conversation.sql` were applied. The organization migration set includes current 0022; the primary existing organization database was never a test target.

Every detached command process group was checked/stopped after command exit. Before each drop, revalidated the ownership comment and original OID and required **zero active database sessions**. Then used plain `DROP DATABASE` (no FORCE), only for the two owned names. Final exact-name query found no owned databases remaining. `run.json` records `groupStopped: true` for every command and `noOwnedDatabasesRemain: true`; ownership and environment/SQL proof are retained without URLs/passwords.

Private URL-bearing `.dev.vars` and Wrangler config were removed. Nonsecret workspace, generated private types/i18n/cache, logs, manifest and failure screenshot are deliberately retained as evidence, not live runtime resources. No owned DB or process group remains. No existing database was reset, seeded, imported, or written; no production, staging, ports 5173/5183/5184, shared auth, or global browser cleanup was used. No commit was created.

## Exact command sequence

Launcher: `node .dev/full-unit-post-localization-driver.mjs`.

Inside the private workspace, using installed dependency binaries and the scrubbed environment:

```sh
drizzle-kit migrate --config drizzle.control.config.ts
drizzle-kit migrate --config drizzle.organization.config.ts
# Guarded direct SQL fixture load against each proven owned target.
paraglide-js compile --project ./project.inlang --outdir ./src/lib/paraglide \
  --emit-ts-declarations --strategy cookie preferredLanguage baseLocale
svelte-kit sync
vitest list --mode test --configLoader runner --maxWorkers 1 \
  --no-file-parallelism --filesOnly --json <artifact-directory>/collected-files.json
vitest run --mode test --configLoader runner --maxWorkers 1 \
  --no-file-parallelism --reporter default --reporter json \
  --outputFile <artifact-directory>/vitest-results.json
```

All preparation commands and collection exited 0; the complete test command exited 1. No subsequent test execution occurred.

Driver: `.dev/full-unit-post-localization-driver.mjs`, SHA-256 `2e79b94358865b14b8e8f3c2d23802e27e10d862ee081a83f9c9c9bad8356436`. Analysis-only helper: `.dev/analyze-post-localization.mjs`. Artifacts include `run.json`, `snapshot.json`, before/after manifests, `untracked-inventory.json`, `expected-files.json`, `collected-files.json`, `analysis.json`, `analysis.log`, `environment-proof.json`, per-role ownership records, migration/i18n/sync/collection logs, complete test log/JSON, and screenshot index. `artifact-manifest.json` hashes the top-level evidence files; exact driver and analysis-helper copies are retained as `driver.mjs` and `analyze.mjs`. The analysis helper was corrected to recognize the two function-scoped real DB factories as well as top-level connection factories; this did not execute or rerun tests.

## Actual PostgreSQL coverage

These files instantiate real control/organization clients against the owned URLs; all **100** cases passed. Other server/schema/repository tests may mock their boundaries and are not inflated into the PostgreSQL count. Names below are relative to `src/lib/server/`.

| File | Passed tests |
| --- | ---: |
| `conversation-analysis-request.spec.ts` | 2 |
| `db/organization/ambassadors.schema.spec.ts` | 5 |
| `db/organization/attribution.schema.spec.ts` | 4 |
| `db/organization/conversation-numbering.schema.spec.ts` | 6 |
| `db/organization/events.schema.spec.ts` | 4 |
| `db/organization/sources.schema.spec.ts` | 3 |
| `repositories/ambassadors-overview.spec.ts` | 1 |
| `repositories/ambassadors.spec.ts` | 5 |
| `repositories/conversation-embeds.spec.ts` | 22 |
| `repositories/conversation-exploratory-analyses.spec.ts` | 6 |
| `repositories/conversation-flow-answer-summary.spec.ts` | 3 |
| `repositories/conversation-reports.spec.ts` | 12 |
| `repositories/conversation-source-summary.spec.ts` | 2 |
| `repositories/organization-sources.spec.ts` | 6 |
| `repositories/participant-account-link-attribution.spec.ts` | 2 |
| `repositories/participant-account-link-merge.spec.ts` | 3 |
| `repositories/participant-context.spec.ts` | 1 |
| `repositories/participant-conversation-attribution.spec.ts` | 6 |
| `repositories/participant-conversation-provenance.spec.ts` | 4 |
| `statement-moderation-store.spec.ts` | 3 |

## Remaining gates / limits

- The invitation consent assertion/copy mismatch remains unresolved. This full-suite gate is **FAIL**.
- Passing replay and settings cases are included in this complete run, not substituted focused results.
- Private i18n compile and sync passed; no root Svelte check/lint or production build was run by this executor.
- No production Node/Cloudflare build, workerd/Cloudflare suite, provider integration, queue/Hatchet lifecycle, Python suite, or E2E behavior is certified.
- Real local SQL repository tests do not prove deployed Hyperdrive/Cloudflare behavior or live external services.
- The test-only E2E lifecycle guard scripts were deliberately not separately executed; they are outside default Vitest selection and remain the other producer's responsibility.

## Authorized test-only correction and complete fresh rerun — current result: PASS

**2026-10-18 follow-up.** The FAIL result and all evidence above remain historical and unchanged. After explicit authorization, changed only the obsolete assertion in `src/routes/(account)/account/invitations/[invitationId]/invitation-consent.svelte.spec.ts:22` to require the **visible exact full paragraph**:

> You are invited to join Test organization with the role: Participant (no administration access).

This checks organization and role together in their invitation context rather than weakening the check to a body substring. Read the actual test, production page and English message first. All existing accept/decline control checks, accept action, two-form count, null-invitation no-controls case, and accepted-response confirmation assertions remain unchanged. No production, locale, auth or route implementation change was made. The exact one-assertion diff is preserved as `test-only.patch` in the new complete-run artifact directory.

### Focused verification, before the full run

- Private workspace: `.dev/invitation-consent-focused-dfc8ba24-232c-4a86-abd9-d32dfd06afa7/workspace/`.
- Source snapshot: **1,244 files**, SHA-256 `1809329e8c7ae7b392c2500cc66c06c5bbf90b6afabc4d62cf7b7c32adcccb64`.
- Private i18n compile, private SvelteKit sync, scoped Prettier and scoped ESLint all exited **0**. `git diff --check` for the changed test also exited **0**.
- Focused Chromium command used `--project client` and the exact invitation-consent test path, `--mode test --configLoader runner --maxWorkers 1 --no-file-parallelism`, default timeouts, no retry or extra exclusions.
- **3/3 tests passed**, Vitest duration **7.28s**, exit **0**, 13:31:09.649–13:31:27.036 UTC command launch/exit.
- Both explicit URL and Hyperdrive targets were unreachable literal loopback **127.0.0.1:1**, with dummy credentials and UUID test names. No database was created or contacted for the focused run; no root secret-file read was needed in focused mode. Process groups were verified stopped and private URL-bearing files removed.
- Shared `scripts/verify-isolated-e2e.guard-test.ts` changed after focused capture, but the immutable private copy did not change. It is outside selected Vitest patterns/dependencies and did not execute.

### Complete fresh integrated result

Exactly **one** newly authorized full suite was run after the focused check, to natural exit. No further suite or focused test execution followed.

| Scope | Files | Passed tests | Failed tests | Skipped / pending / todo |
| --- | ---: | ---: | ---: | ---: |
| Complete default Vitest suite | 176 | 1,041 | 0 | 0 |
| Server | 140 | 942 | 0 | 0 |
| Chromium client | 36 | 99 | 0 | 0 |
| Real PostgreSQL subset, included in server | 20 | 100 | 0 | 0 |

**176/176 files passed. Exit status 0.** Vitest duration **117.79s**. Full command launch/exit: **13:32:16.873–13:34:30.865 UTC**; entire driver including migrations/preparation/cleanup: **13:31:44.348–13:34:31.788 UTC**.

The command was the same unfiltered complete command as above:

```sh
vitest run --mode test --configLoader runner --maxWorkers 1 \
  --no-file-parallelism --reporter default --reporter json \
  --outputFile <new-artifact-directory>/vitest-results.json
```

Existing default timeouts (including Chromium's 15-second timeout) were unchanged. No retries, raised timeouts, application fixes, added skips/exclusions or test selectors were used in the full command. Private current i18n compile/sync, both normal migrations, and pre-run collection all exited 0. The prior passing replay/settings cases remain included here; the invitation-consent file now passes all three cases, including every preserved explicit-consent assertion.

Reconciliation in `analysis.json`: **176 expected = 176 collected = 176 actually reported**, with zero missing/extra files and zero newly selected/removed files at the post-run inventory check. All **53 nonignored untracked selected test files** executed. The actual PostgreSQL subset remains the same 20 files listed above, now **100/100 passing**; mocked server tests are not labeled PostgreSQL integration coverage.

### Exact source, immutable capture and historical preservation

- Git HEAD: `15daacbb5e973af9bec81a4814aba90e7c93c474`, plus current modified tracked and nonignored untracked files; not a HEAD archive.
- Complete-run UUID: `2615594a-b647-42f0-81ce-806c2c0614eb`.
- Complete snapshot: **1,244 files**, SHA-256 **`06ef06c6c404e8569ae585fc8a2c3b588afef6658c09fc8ed44abfe12f554b33`**; same hash definition as above.
- New artifact directory: `.dev/invitation-consent-complete-2615594a-b647-42f0-81ce-806c2c0614eb/`.
- `source-before.json`, `snapshot.json`, `source-after-capture.json` match exactly; no mixed capture or recopy occurred. The complete workspace was freshly captured after the focused check, including then-current E2E harness files, not copied from the old failed workspace.
- Selected application/test/dependency code was stable through the run. The only captured shared-tree files changed during it were documentation: `docs/reviews/2026-10-17/working/isolated-e2e-execution.md` and `scripts/verify-isolated-e2e.md`. Private manifest-listed inputs were unchanged except the already documented private Vite cache configuration and removed/replaced Wrangler config.
- The 932-file `src/`, `messages/`, `project.inlang/` audit shows **only the invitation-consent test differs** from the previous failed-run application snapshot. No new files in those domains appeared, and there were zero changes between the post-patch audit and the final audit at **13:35:18 UTC**.
- Aggregate application-domain hash before patch: `e8ba4757fe36469ab90c2901b62810a41bd6ef52b6cd3ec8a26ae96d21152a01`.
- Aggregate application-domain hash after patch **and** at final audit: `74d3ecae3bc96557d7fabb003013941433222001505a8c3ddff39c7e7215c232`.
- Patched test content SHA-256: `5f9809ee260c94ce5411a66d234d355c4c6951f2434ffb70f1327036eb223d00`.
- `app-integrity-proof.json`, `app-before.json`, `app-after-patch.json`, and `app-final.json` retain this evidence. The new audit independently rehashed the previous failed run's artifact manifest and screenshot: **zero historical artifact mismatches**. Its 1,040-pass / 1-fail result, logs and screenshot were not overwritten.
- E2E `*.guard-test.ts` files still do not match selected `*.{test,spec}.{js,ts}` patterns; no harness imports were introduced in selected `src` or script specs. E2E preparation work was neither executed nor certified by this run.

### New owned resources and cleanup

Reused the inspected ownership/isolation procedure in the new private driver `.dev/invitation-consent-verification-driver.mjs`; its exact copy is `driver.mjs` in the new artifact directory. Shared dependencies alone were symlinked, Vite cache remained private, and compile/sync generated output only inside the new workspace. No shared auth/browser, existing database, shared `.svelte-kit`, ignored generated Paraglide, media, root checks/build, E2E runtime or service port was used.

| New owned database | Creation OID | Final state |
| --- | ---: | --- |
| `juno_unit_2615594ab64742f081ce806c2c0614eb_control` | 133119 | Dropped |
| `juno_unit_2615594ab64742f081ce806c2c0614eb_organization` | 133406 | Dropped |

Each had exclusive ownership-intent creation, successful atomic `CREATE DATABASE ... TEMPLATE template0`, recorded OID/owner/UUID comment, `current_database()` proof before migrations, and matching ownership proof before owned fixtures. Both literal loopback environment DSNs and both Hyperdrive bindings targeted only these names. Child environment was scrubbed; no populated fallback, real provider credentials or copied root `.dev.vars` was used.

All owned command groups were stopped and verified before cleanup. Each drop required the original OID, ownership comment and **zero active sessions**, then plain guarded `DROP DATABASE`; final exact-name query confirms **no owned databases remain**. Private URL-bearing `.dev.vars`/Wrangler config were removed. `run.json` contains every command exit, PID, group-stop receipt, ownership proof and drop receipt. Nonsecret workspace/cache/generated files and artifacts are deliberately retained, not live resources. Ports 5173/5183/5184 and all other pre-existing services and browser sessions were untouched.

### Artifacts and remaining limits

New artifacts include complete test log/JSON, collection/inventory reconciliation, per-role ownership records, sanitized environment proof, migration/compile/sync logs, full before/after manifests, the test-only patch, application integrity proof, copied driver/analysis/audit scripts, and `artifact-manifest.json`. Focused artifacts include its separate 3-case JSON/log plus scoped formatter/linter logs and their hashes.

The current complete JS unit/integration gate is **PASS** for this exact test-only-patched snapshot. Passing assertions do not remove retained Vite SSR `wrapDynamicImport` errors or Svelte `derived_inert` diagnostic warnings from the full log. No independent patch-review approval is inferred from test success.

No production build, Cloudflare/workerd runtime, queue/Hatchet lifecycle, Python suite, external providers or E2E behavior was run or certified. No commits, production/staging operations, original-database writes or additional test-run loop occurred.
