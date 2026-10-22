# Current complete unit suite — staged only, awaiting parent release

## Status

**INFRASTRUCTURE STAGED; SNAPSHOT PRE-FINAL AND BLOCKED; NOT EXECUTED.** Prepared 2026-10-18 at 14:30 UTC; static safety audit completed 14:31 UTC. A subsequent parent notification superseded this snapshot: the real Kit `update()` focus-reset behavior exposed an EN/SK focus-stealing failure not modeled by the old 20-case component mock. This capture predates the final focus fix and new regressions. It must not be used for the full suite or labeled final-ready. No SQL connection, database creation/migration/fixture/drop, browser, Vitest execution, or Vitest collection occurred. No application/test source was edited. No assertion was changed.

The prior **176 files / 1,041 tests PASS** (server 942, client 99; real PostgreSQL 20 files / 100 tests) remains historical evidence for its earlier snapshot, **not a current result**. The historical report, driver and artifact directory were read, not rewritten. This staging does not re-certify them or claim all historical root metadata was untouched.

Parent must separately release root application/test changes **after active 117 E2E is complete**. Another author will design/implement the focus patch and regressions privately first. This executor made no root application/test writes. After that patch is applied under parent release, a **new complete snapshot/manifest/static inventory is mandatory before any full suite**. This old stage's status is explicitly blocked; even a release JSON cannot enable its driver. No polling/waiting for that executor was started. All stage commands have returned; no owned background groups, database clients, browser sessions or other live handles remain.

## Owned private artifacts and pinned source

Directory (Git-ignore verified; top directory and workspace mode 0700):

`.dev/full-unit-current-a97049b4-8331-48da-b860-5b19d0601223/`

- Staged infrastructure driver (execution blocked for this superseded snapshot): `driver.mjs`; SHA-256 **`1baf40389bc892ffcdece44b501ad1e711487511c5b563ca13ff1256cc0e3d36`**.
- UUID: **`a97049b4-8331-48da-b860-5b19d0601223`**.
- Git HEAD: `15daacbb5e973af9bec81a4814aba90e7c93c474`; capture includes dirty tracked files and nonignored untracked files, not a HEAD archive.
- Complete safe source capture: **1,240 files** in `workspace/`.
- Snapshot SHA-256: **`ec4f6e6936687dabc22bc1a4cb6fdb2951b5ec5dd3ba466fbcac3452f97445df`**.
- Pinned non-review input SHA-256: **`7627c8b7aa34d9dde91686b3982c4019b043459301e26f3afbaaad49b6ae930b`**.
- Application/localization plus eligible-test audit: **936 files**, SHA-256 **`b78caa18224fa1fd89efaaf2b5d29e6df2539727404780b9d1dbd536ec77bc9a`**; zero changes between capture and static final audit.

Digest convention: SHA-256 of sorted `relativePath + NUL + contentSHA256 + LF` records. `source-before.json`, `snapshot.json`, `source-after-capture.json` are identical, and the private snapshot still matches. No stale generated output or secrets were copied. Hidden metadata, ignored generated Paraglide/SvelteKit output, dependency directories, secret-like files and runtime artifacts are excluded. Ancestor and final-component symlinks in source are rejected. Dependency links are handled separately below.

All `src/`, `messages/`, `project.inlang/` and eligible tracked/nonignored-untracked tests are audited. Relative to the last green application/test capture, `source-audit.json` identifies exactly these six changed/new inputs (full hashes retained there):

1. Conversation `settings/+page.svelte`.
2. `settings/settings-repeat-save.svelte.spec.ts` (current corrected test types).
3. `statements/[statementId]/+page.svelte`.
4. New `statements/[statementId]/moderation-reason.ssr.spec.ts`.
5. Organization `admin/settings/embeds/+page.server.ts`.
6. `admin/settings/embeds/page.server.spec.ts` (current corrected test types).

These are the three application fixes and associated current test inputs, not additional edits by this executor. The reported fresh global Svelte check (0 errors, 4 baseline warnings) was **not rerun here**.

The driver re-enumerates all source before execution, immediately before the full suite, and afterward. New/changed/removed non-review inputs block or fail verification. Review notes under `docs/reviews/` may continue changing; their differences remain in the broad manifests but are not misrepresented as application drift. This report itself is such a later review note. The immutable captured workspace is never recopied during execution. Private post-run input audits permit only the explicit private Vite-cache patch and removed/replaced Wrangler safety configuration.

## Static expected inventory — not collection/runtime counts

`expected-files.json` applies the existing default Vite project include/exclude rules to all deduplicated `git ls-files -c -o --exclude-standard` source. It is **not a changed-files selection**.

| Static expected scope | Files |
| --- | ---: |
| Complete default server + client projects | **177** |
| Server | **141** |
| Chromium client | **36** |
| Nonignored untracked eligible tests | **54** |
| Historical PostgreSQL opt-in files retained | **20** |

All old **53** nonignored-untracked selected tests remain included. The only added selected file relative to the historical 176 is `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/[statementId]/moderation-reason.ssr.spec.ts`. No old selected file was removed. E2E `*.guard-test.ts` files remain outside the default patterns and are not executed by this driver.

The 20 settings, 25 retired-embed and 10 new-SSR case counts supplied with the release request are expectations/context, **not fresh observed runtime results**. Actual collected files, actual test totals, complete project totals and actual PostgreSQL assertion counts must be reconciled later. `postgres-files.json` pins the same 20 historical real-DB files; populated explicit private control/organization environment URLs enable their existing database opt-ins. Mock-only tests are not labeled SQL coverage.

## No-install dependency and CLI boundary

Only the existing **Node 24.22.0** binary is used:

`/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node`

No package-manager command, installation, download, build or `.bin` wrapper was used. In particular, **no `pnpm run` / `pnpm exec`**, which previously caused auto-install/root metadata write-through, appears in the new runner. No old historical runner is used for execution.

The released helper's actual export **`linkWorkspaceDependencies(root, workspace)`** was read and reused from a pinned private `dependency-layout.ts` copy; helper SHA-256 **`c719ee312753d5550be7b586cbf4c1fc7ded587ea79060f46d770b14e1a919c7`**. `verify-isolated-e2e.ts` was never imported. It would execute its main program.

The private `node_modules` and scope containers are real directories. Exactly **76 declared package links** point to validated installed package directories. Each source package name/manifest and allowed canonical path was validated. Static audit found no metadata, dot-entry, `.bin`, cache, `.pnpm` store or unexpected entry linked into the private layout. `dependency-links.json` records package targets/manifest hashes. This is package-only linking, **not** a symlink of the root dependency container.

`installed-clis.json` pins verified real installed CLI paths/content hashes:

- Vitest **4.1.10**, `vitest.mjs`.
- Paraglide **2.23.2**, `bin/run.js`.
- SvelteKit **2.70.2**, `svelte-kit.js`.
- Drizzle Kit **0.31.10**, `bin.cjs`.

Later commands use `spawn(pinnedNode, [verifiedCLIPath, ...args])` directly. `project.inlang/settings.json` already selects **only the installed local** `@inlang/plugin-message-format/dist/index.js`; its target/content hash is pinned in `local-plugin.json`. No CDN module is introduced.

No compile/sync was needed to prepare this static stage, so none was performed. Later private Paraglide compile and SvelteKit sync retain the last-green arguments. Their generated files, working directory, Vite cache, HOME, XDG cache/config/data and temporary directory will all be owned private locations. No root-generated files or root metadata repairs are permitted.

## Root read-only metadata diagnostic

`metadata-before-staging.json`, `metadata-after-staging.json` and `metadata-stage-final.json` contain equal content SHA-256, size and modification-time observations for:

- Root `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`.
- `node_modules/.modules.yaml`, `.package-map.json`, `.pnpm-workspace-state-v1.json`.
- `node_modules/.pnpm/lock.yaml`.

**No changes during this staging interval.** The diagnostic JSON field named `mtimeNs` contains the string representation of Node's `stat.mtimeMs` (milliseconds), not nanoseconds. These observations do not establish historical metadata provenance before staging, and no metadata was repaired or rewritten. The future driver records a fresh before/after metadata pair and treats a difference as a failed gate.

## Later one-shot release and execution contract

Importing `driver.mjs` has no setup side effects. Invoking it without the required fresh release arguments fails before writes, dependency/application/SQL-module imports, child processes or network operations. The negative guard was actually checked: **exit 1**, expected refusal, zero artifact-directory changes. `safety-audit.json` retains this proof.

**Do not execute this superseded snapshot, including after 117 E2E.** Its `stage.json` status was changed to `SUPERSEDED_PRE_FINAL_FOCUS_FIX_DO_NOT_EXECUTE`, which fails the existing preflight before SQL/module setup. `superseded.json` records the parent instruction. Create a NEW owned UUID directory and adapt the staged infrastructure's UUID/path, then recapture all current inputs after the parent-released final focus patch/regressions. Verify fresh hashes, metadata, dependency isolation and full static inventory again. Do not relabel the old capture or reuse its release-consumption state.

The following JSON/command are retained only as the **release-interface design for the replacement stage**, not authorization for this UUID. The replacement parent release JSON must bind its new ID/snapshot hash, with these fields:

```json
{
  "id": "a97049b4-8331-48da-b860-5b19d0601223",
  "snapshotSHA256": "ec4f6e6936687dabc22bc1a4cb6fdb2951b5ec5dd3ba466fbcac3452f97445df",
  "authorizeOneFullSuite": true,
  "active117E2EComplete": true,
  "parentRelease": true,
  "nonce": "<fresh UUID>",
  "issuedAt": "<fresh ISO timestamp>"
}
```

The timestamp must be no older than five minutes and not in the future. A valid release is exclusively consumed with `flag: wx`, preventing reuse. No release file has been created/consumed. The driver requires an explicit parent-provided `JUNO_UNIT_LOCAL_ADMIN_URL` pointing to literal `127.0.0.1:<explicit-port>/postgres`; it never reads root `.dev.vars` or saved CLI authentication. Do not place that URL in reports, terminal output or committed files.

The eventual command shape is:

```sh
/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node \
  .dev/full-unit-current-a97049b4-8331-48da-b860-5b19d0601223/driver.mjs \
  --execute --release-file <fresh-parent-release-file>
```

**This command has not been run with authorization.** Source/dependency/plugin/CLI drift blocks execution before consuming the release or connecting SQL. If current non-review inputs have changed, stop and create a new current snapshot rather than certifying this one as fresh.

Later ownership contract:

- Fresh exact UUID database names `juno_unit_a97049b4833148dab8605b19d0601223_control` and `juno_unit_a97049b4833148dab8605b19d0601223_organization`; absence check, exclusive creation intent and successful atomic `CREATE DATABASE ... TEMPLATE template0` required.
- Record original OID, owner and UUID comment; verify all three and `current_database()`/`current_user` before migrations, fixtures and the full suite.
- Both explicit environment URLs **and both Hyperdrive fallback bindings** point only to the corresponding owned names. Private service/provider configuration is stripped. No inherited provider credentials, email, queue, Docker, shared auth or populated database fallback.
- Same current migrations and normal development-conversation SQL fixtures as the last green procedure, applied only after target guards.
- Stop/prove every owned child process group; require matching original OID/owner/comment and **zero active sessions** before plain `DROP DATABASE` (no FORCE). Preserve and report rather than drop if proof fails. Verify exact-name absence afterward and remove private URL-bearing configuration.

The original approximately 1.9-million-row database is not a target. **No connection was opened during staging, including read-only inspection of it.**

## Preserved full-suite command semantics

After guarded database provisioning, the eventual direct-Node sequence is:

1. Drizzle migrate for control and organization; guarded normal fixtures.
2. Paraglide `compile --project ./project.inlang --outdir ./src/lib/paraglide --emit-ts-declarations --strategy cookie preferredLanguage baseLocale`.
3. SvelteKit `sync`.
4. Vitest `list --mode test --configLoader runner --maxWorkers 1 --no-file-parallelism --filesOnly --json <owned>/collected-files.json`.
5. Exactly one Vitest `run --mode test --configLoader runner --maxWorkers 1 --no-file-parallelism --reporter default --reporter json --outputFile <owned>/vitest-results.json`.

Collection is deliberately deferred because it can load DB setup. Later actual collection must exactly match expected paths **and projects** before running. Actual JSON runtime files must match the same full inventory; all assertions/files must pass, with **zero failed/pending/todo/skipped cases**. The same 20 PostgreSQL files must actually report passed assertions. Complete output will be retained even on failure. No automatic focused retry or second full run exists.

`--maxWorkers 1 --no-file-parallelism` is the **documented last-green serialization**, **not default CI scheduling**. Existing assertion requirements, project definitions and default timeouts (including client 15 seconds) are unchanged. There are no selectors, extra exclusions, retries, weakened assertions or timeout increases.

## Handoff / limits

Supporting evidence: `stage.json` (now explicitly blocked), `superseded.json`, `snapshot.json`, three capture manifests, `source-stage-final.json`, `source-audit.json`, static inventory/summary, PostgreSQL file list, dependency/CLI/plugin pins, three metadata diagnostics, `safety-audit.json`, and `artifact-manifest.json`.

The 177-file inventory and all source hashes above describe this **pre-final-focus-fix snapshot only**. The infrastructure/isolation audit passed for that capture; it is not final source readiness. The reported 0-error typecheck likewise applies only to the old current source and does not certify the forthcoming private patch.

No complete-current PASS, fresh runtime case count, Svelte check, production build, Cloudflare/workerd test, E2E, Python test, provider integration or migration execution is claimed. No ports 5173/5183/5184, other owners' services, shared browser/auth state or commits were touched. Parent resumes this executor for **one** actual complete suite only after separate release.
