# Cloudflare runtime verification — stopped during private preparation

## Actual disposition

**Neither Cloudflare suite ran. No Cloudflare test PASS is claimed.** Execution stopped when the
first authorized preparation command unexpectedly performed a dependency installation/download.
That violated the explicit no-install constraint; the executor did not continue, retry the suites,
change their assertions, or substitute another test path.

| Step | Actual command | Result |
| --- | --- | --- |
| Private effective-config inspection | `node proof.mjs` | Initial proof assertion failed on macOS `/var` versus `/private/var` canonicalization; no build/tests |
| Corrected private path proof | `node proof.mjs` | Exit 0; effective Wrangler bindings inspected before preparation |
| First preparation | `pnpm exec svelte-kit sync` | Exit 0, but **preparation safety FAIL**: pnpm recreated private `node_modules`, downloaded/added 586 packages, and ran dependency postinstalls plus the project prepare hook |
| Localization preparation | `pnpm i18n:compile` | **NOT REACHED** |
| Authorized single private build | `NODE_ENV=production pnpm exec vite build --mode test` | **NOT REACHED**, not PASS/failure of the application build |
| Web suite | `pnpm test:cloudflare:web` | **NOT REACHED**; 0 executions, no test counts/results |
| Prototype suite | `pnpm test:cloudflare:conversation-live` | **NOT REACHED**; 0 executions, no test counts/results |

There was no explicit `pnpm install` invocation, but the preparation command's actual installation
side effect still exceeded authorization. The full log begins `Recreating .../workspace/node_modules`,
then reports `Packages: +586`, download progress through 586, and esbuild/workerd/agent-browser/Sentry
CLI postinstalls. It ends `. prepare$ svelte-kit sync`, `. prepare: Done`, and
`Done in 32.1s using pnpm v11.21.0`. This is not a clean dependency-reuse preparation result.
No further executable project command was run after discovery. The exact trigger for pnpm's
automatic recreation was not established. Do not reuse this dependency tree as proof of the original
controlled-link contract, and do not infer that the downloads were authorized.

## Scope and preflight

Read root `AGENTS.md`, all of `docs/development.md`, and the complete
`23386e09-796a-4cf` preflight result from its recorded subagent result. Inspected actual package
scripts, both Vitest Cloudflare configs, both Wrangler configs, web test, prototype worker and its
test, localization settings, Sentry gating/plugin implementation, and Wrangler/test-pool internals.

The intended coverage remains **crypto + prototype Durable Object only**:

- `src/lib/runtime.worker.test.ts`: one Web Crypto SHA-256/32-byte digest smoke test.
- `workers/conversation-live/conversation-live.worker.test.ts`: three tests for snapshots, acceptance
  of newer/rejection of stale clustering results, and WebSocket snapshot/update delivery.
- Prototype implementation imports schema/contracts and uses only its local DO storage and internal
  stub dispatch for these paths; no application Postgres query/fixture is involved.

This does **not** cover application DB integration, reports, invitations/UI, queue processing,
provider delivery, auth, or application worker request paths. No database creation, database
connection, database/admin command, app server, browser, Docker operation, runtime/auth mutation,
or commit was requested or performed by the executor. The automatic install did invoke a
`workerd` **postinstall script**, not either workerd test suite. Its agent-browser postinstall
reported finding installed system Chrome; no browser command was launched by the executor.

## Private current-input snapshot

Preserved private resource root (mode 0700):

```text
/var/folders/_7/px5lzgc975df7638q14ctdmw0000gn/T/juno-cf-01a14f35-7p7nf8dp
```

The canonical macOS alias is `/private/var/folders/...` for this same directory. All commands ran
with its `workspace` directory as cwd, never the root checkout. UUID:
`8da449a440ef496b91c414d97d5e45db`.

- Enumerated current tracked + untracked nonignored paths using
  `git ls-files -z --cached --others --exclude-standard`; read current bytes, **not HEAD**.
- Copied 1,110 regular inputs, preserving executable modes. Rejected source symlinks.
- Rehashed every copied source input against root before execution; all matched at that point.
- Excluded `.dev`, credentials/env files (including examples), `.pi`/`.agents`, generated Paraglide,
  `.svelte-kit`, node_modules, media/binary assets, and review evidence documents. No saved auth,
  root `.dev.vars`, shared generated output, or existing runtime state was read/copied.
- Exact per-input SHA-256/size/path inventory: private `input-manifest.json`.
- Inventory-file SHA-256:
  `3e6e7dae7acb61481c56bd6606c417a879db96dfa62b4936561abb085905cbcf`.
- Exclusion inventory: private `excluded-paths.json`.
- Initially created an owned `node_modules` directory with individual dependency-entry links,
  omitting `.vite*` and `.cache*`. **pnpm later replaced this private dependency directory**, as
  recorded above. Do not describe final preparation as dependency-link-only.
- Final read-only source comparison found `eslint.config.js` changed after snapshot capture;
  no source edits were made by this executor. The private input snapshot was not refreshed to
  incorporate that concurrent change.

## Environment, configuration and binding proof before preparation

The Python process runner passed a newly constructed allowlist environment to every child, not an
inherited environment with a few credentials removed. `NODE_OPTIONS`, provider/Sentry/Cloudflare/
Hatchet/email tokens, database override variables, deployment selectors, and auth state were absent.
`HOME`, all three XDG paths, TMP/TEMP/TMPDIR and Wrangler logs were under the private resource root.
`CI=true`, `NODE_ENV=production`, `WRANGLER_SEND_METRICS=false`, `DO_NOT_TRACK=1`, and
`CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV=false` were explicit. No provider/upload token was present.

Private root `.dev.vars` and Wrangler vars contained only dummy values. The prototype had an empty
private `.dev.vars`. All DB env URLs and **both** effective Hyperdrive connection strings were:

```text
postgres://unused:unused@127.0.0.1:1/juno_cf_test_8da449a440ef496b91c414d97d5e45db
```

`BETTER_AUTH_URL` and `JUNO_ANALYSIS_API_URL` were `http://127.0.0.1:1`; the auth secret was an unused
test literal, dev routes false, email provider disabled, and Sentry environment test. No populated
`juno_control`/`juno_organization` URL remained in the effective worker options.

The private proof script used Wrangler's actual `unstable_readConfig` and
`unstable_getMiniflareWorkerOptions`, asserted the canonical private config path, disabled metrics
and observability, both unreachable Hyperdrive URLs, local R2, no external workers, and no `:5432`
or populated database fallback in serialized effective options. It wrote the complete result and
allowlisted environment to private `effective-config-proof.json`. This was actual binding
conversion, not merely an assumption from private cwd.

Effective web bindings: dummy text vars, `CF_VERSION_METADATA`, private-UUID local
`ORGANIZATION_ASSETS` R2, both unreachable Hyperdrives, and `ASSETS` pointing inside private
`.svelte-kit/cloudflare`. No D1, queues, services, workflows, email send binding or external worker.
Effective prototype bindings: local `CONVERSATION_LIVE` class `ConversationLiveCoordinator`,
`useSQLite: true`; no Hyperdrive, R2, external worker or text credential bindings.

Private-only overrides (no shared source/config edit):

- Both Wrangler configs: removed deployment `env` blocks; disabled metrics/observability,
  workers.dev and preview URLs. Web: replaced both Hyperdrive URLs, set local R2 bucket identity,
  `remote:false`, and dummy vars. `remote:false` was also included for Hyperdrive; Wrangler warns
  it is an unexpected field there. **The proof of Hyperdrive safety is the converted unreachable
  connection strings, not this unsupported flag.**
- Both pool configs: `remoteBindings:false`, private `cacheDir`, and
  `miniflare: { durableObjectsPersist:false, r2Persist:false, cachePersist:false, kvPersist:false }`.
  Assertions, test includes, skips and default timeouts were untouched.
- Main Vite config: only explicit private `cacheDir` added. Private `node_modules` parent initially
  ensured Vite's `.vite-temp` would not write through a root node_modules symlink.

Private override SHA-256 values:

| File | SHA-256 |
| --- | --- |
| `wrangler.jsonc` | `a0514097d53322b7b1c36d622716ebb6ade1e3aa22a53a73d54181425387a827` |
| prototype `wrangler.jsonc` | `c9ee3c0bb808292f0ae5977aeaa93906f2f585a07e233c63764e2bd5a469a695` |
| `vitest.cloudflare.config.ts` | `0b9f6d2098994aa8b086ee06f5441407781be04878be94c6515ee5e01277bad9` |
| `vitest.conversation-live.config.ts` | `229bb62134b8ea351db298233df01a741c19885e3527bdfb71a2280bb3791444` |
| `vite.config.ts` | `fff6614de038bffc6dbe290747677517ce328c2da27a01e4251d0eeaf41b7440` |

Wrangler source inspection confirmed `.dev.vars` resolves beside the supplied config, dotenv
fallback is separately gated, global config uses the private HOME/XDG paths, and global cache uses
private XDG cache. Pool source inspection confirmed `remoteBindings:false` skips remote proxy
session creation. Pool Miniflare global options do not set a persistent storage root; test storage
would be ephemeral under the private TMPDIR. **No runtime storage was actually exercised**, so this
is configuration/source proof, not an observed DO storage result.

`src/lib/sentry.ts` already disables runtime SDK behavior while building and in Vite test mode.
Installed Sentry plugin source creates its upload/telemetry plugin only when source-map upload (or
bundle optimization) is enabled; the current config supplies `autoUploadSourceMaps=false` without
an auth token and no bundle optimization option. No Sentry source override was needed. The intended
build was optimized production-shaped `--mode test`; **it was not reached**, so no output/test-mode
artifact verification is claimed.

## Process and resource closure

Each executable command was launched with Python `start_new_session=True`, recorded PID=PGID,
private log, explicit safe env and private cwd. The runner observed process group membership,
waited for exit and checked remaining group members. No process was killed by port or name.

Recorded groups: initial proof **8976**, corrected proof **9503**, preparation **10170**.
All three had **zero remaining group members** immediately after completion and in the final
independent `ps` check. Final `lsof -nP -F pft +D <private-root>` returned exit **1**, empty stdout
and empty stderr: no open private-tree file handles were reported. Proof is in private
`cleanup-proof.json`; per-command process/result inventories are `*.result.json`.

Private logs and resources were **preserved**, not deleted, because of the unexpected install and
the need to retain evidence. No claimed shared-state cleanup was attempted. This executor did not
inspect/pause/stop/reconfigure ports 5173, 5183 or 5184, touch the saved browser or existing database,
or interact with other owners' running services. The process-group/handle checks establish closure
of the recorded owned commands, not a retrospective audit of every dependency postinstall side
effect outside the private tree.

Evidence files under the private root: `logs/config-proof.log`, `logs/config-proof-final.log`,
`logs/sync.log`, `logs/wrangler.log`, `effective-config-proof.json`, `input-manifest.json`,
`excluded-paths.json`, `safe-env.json`, `run.json`, all three `*.result.json`, and
`cleanup-proof.json`. Preparation/runner/closure helper scripts were retained under
`/tmp/juno-cf-{prepare,run,close}-01a14f35.py`.

This result does not supersede the separate 47e saved-browser, 6b private Vitest, or 031 E2E
harness-sync evidence. In particular it is **not a second E2E execution** and does not turn build
preparation or either Cloudflare suite green.

## Read-only diagnosis — pnpm auto-install and minimum proposed remedy

No pnpm/runtime CLI, sync, install, test, build or DB command was executed for this diagnosis.

**Installer: pnpm 11.21.0, not SvelteKit, Vite or the SDK.** The executable selected by PATH,
`/Users/beowulf/.vite-plus/bin/pnpm`, resolves to the native Vite+ 0.3.3 `bin/vp` shim. The project
pins `pnpm@11.21.0`; that cached pnpm's `dist/pnpm.mjs` supplies the decisive implementation:

- Line 168216: default `"verify-deps-before-run": "install"`.
- Lines 272878 and 272491: `exec` and `run` invoke `runDepsStatusCheck` before the requested command.
- Lines 271628–271640: stale dependencies construct an `install` command; the `"install"` case
  invokes it synchronously. Thus `sync.log:1` is `Recreating .../workspace/node_modules`, followed by
  `Packages: +586`, downloads, dependency postinstalls, and only afterward `. prepare$ svelte-kit sync`.

The private node_modules metadata initially linked the root checkout's state. pnpm's status check
compares **absolute project directories** (216206–216217); root-keyed workspace state cannot describe
this private workspace. Private HOME/XDG additionally changes the default content-addressed store:
root metadata uses `/Users/beowulf/Library/pnpm/store/v11`, private installed metadata uses private
`xdg-data/pnpm/store/v11`. Compatibility checking rejects a different store (209935–209940), and
CI permits recreation without prompting. The original status `issue` was not logged, so the first
failing predicate cannot retrospectively be distinguished from earlier settings checks.
Neither project/private `.npmrc` nor private user/global config exists; workspace YAML has no
`verifyDepsBeforeRun` override. No credential values were printed.

**Minimal no-install setting:** lowercase `pnpm_config_verify_deps_before_run=false` in every
private child environment, including nested commands. pnpm explicitly honors this exact variable
at 168826–168827 and itself supplies the same value to child commands at 168537–168539. It prevents
the install switch branch; `--offline` does not. However, string `"false"` remains truthy at the
outer check: status checking can still update metadata. Do not combine this with shared writable
metadata links. For E2E's two preparation commands, direct Node to existing package bins below is
the smaller, stronger bypass: no pnpm/shim/status-check at all. Preserve private cwd, safe env,
arguments and owned process groups. No remedy was executed or source harness changed here.

**Integrity/shared-state correction:** root/private lockfile and package.json match the original
snapshot; the seven CLI entry files below are byte-identical between root and private installation.
Private copied-input differences are only the five recorded config overrides. Shared node_modules
cannot be called untouched: `.pnpm-workspace-state-v1.json` remains a symlink to root; purge preserves
that dotfile (210078–210085), install updates workspace state (218488–218496), and write-file-atomic
realpaths the destination before replacement (40017, 40059). This is a concrete shared metadata
write-through path. Treat that metadata as touched; no pre-run checksum exists to attribute final
bytes. Current root metadata mtimes are later than sync's exit, so they do not isolate this run from
other owners. No package-content corruption was observed in the bounded CLI comparison; no full
shared dependency-tree integrity claim is possible. Root source comparison now also shows concurrent
E2E harness/guard/environment changes plus eslint config changes; this diagnosis did not make them.

### Existing CLI mapping (proposals only; not executed)

Use `/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node` with the absolute entry below
under `/Users/beowulf/code/demdis/juno/node_modules/`:

| Tool | Existing package `bin` entry | Preserve arguments |
| --- | --- | --- |
| SvelteKit | `@sveltejs/kit/svelte-kit.js` | `sync` |
| Paraglide | `@inlang/paraglide-js/bin/run.js` | `compile --project ./project.inlang --outdir ./src/lib/paraglide --emit-ts-declarations --strategy cookie preferredLanguage baseLocale` |
| Vite | `vite/bin/vite.js` | CF: `build --mode test`; E2E: existing `build --mode test --config e2e.vite.config.ts --configLoader runner` |
| tsx | `tsx/dist/cli.mjs` | existing script path and args |
| Wrangler | `wrangler/bin/wrangler.js` | existing args; wrapper launches its installed CLI with Node; E2E already uses `wrangler/wrangler-dist/cli.js` directly |
| Playwright | `@playwright/test/cli.js` | existing `test` arguments; no browser install |
| Vitest | `vitest/vitest.mjs` | respective `run --config vitest.cloudflare.config.ts` / `vitest.conversation-live.config.ts` |

The package scripts involved here contain no pre/post lifecycle wrappers beyond these CLI commands.
Direct CLI use must explicitly preserve `NODE_ENV`, private paths and the Paraglide argument list;
there is no required pnpm lifecycle behavior for these two generators. E2E Vite is already launched
through an existing root `.bin` entry rather than pnpm. CF's mandated script names can be retained
with the exact lowercase environment override and **owned, nonlinked metadata**, subject to fresh
review/authorization; direct Vitest substitution is not silently authorized by this diagnosis.

pnpm implementation inspected:
`/Users/beowulf/.vite-plus/package_manager/pnpm/11.21.0/pnpm/dist/pnpm.mjs`, SHA-256
`293dcced3c77f5a633352076fe4c9a768e60c6992ed58bc695b465f839fe9615`.

One explanation for earlier nested pnpm executions not installing is pnpm's automatic child variable
above; another is different pnpm/version or metadata topology. No controlled earlier environment
capture was compared, so private-vs-nested location alone is not established as the explanation.
Both Cloudflare suites and the second E2E execution remain **NOT RUN by this executor**.

## Second authorized attempt — direct Node only; both narrow suites PASS

This later attempt changes the Cloudflare test disposition **only**. The first STOP, unauthorized
installation incident and shared-metadata disclosure above remain intact. No restoration of root
metadata was attempted. No second E2E execution or app build was performed.

### New owned inputs and dependency boundary

Fresh private root:

```text
/var/folders/_7/px5lzgc975df7638q14ctdmw0000gn/T/juno-cf2-01a14f35-ropr0j60
```

Canonical alias: `/private/var/folders/...`. Root mode 0700; commands used its `workspace` cwd.
UUID: `1e5ff98ad74345278c3d3b494a0153b9`. This is **not** the incident workspace or its installed tree.

Copied 968 current tracked/modified/untracked nonignored required inputs from root: top-level
configuration/manifests plus `src`, `workers`, `messages`, `project.inlang`, and nonmedia `static`
inputs. Excluded env/secrets/auth, shared generated Paraglide, `.svelte-kit`, runtime state,
node_modules, media, and unrelated scripts/services/review documents. Rehashed all copied source
inputs immediately after copying: consistent then. Exact inventory is private `input-manifest.json`,
SHA-256 **`219c01aed0d5bc9e6fd260061494b8faa8f990a4764ac5dbc0de7f4138933947`**;
private `excluded-paths.json` records exclusions.

Created a **real private node_modules directory**, real scope directories, and **76 individual
package symlinks** to existing root package directories. No `.bin`, `.pnpm*`, `.modules.yaml`,
`.cache`, `.vite`, `.mf`, or other hidden entry was linked/copied. No scope container was a symlink.
Read-only assertions verified this before preparation; exact targets are in `dependency-links.json`.
After testing the only new top-level hidden entries were private **real directories** `.vite-temp`
and `.mf` (`.mf/cf.json`); there were still no hidden metadata/cache symlinks.

### Effective configuration and environment proof

Ran a direct Node proof script using actual Wrangler `unstable_readConfig` and
`unstable_getMiniflareWorkerOptions` **before** sync or tests; exit 0. Full environment and converted
bindings: private `effective-config-proof.json`. Proof script SHA-256:
`2b152ec15a49516074b55bddd6ae59a88570cf35f8b9dc5fe2c3fb0f7707284e`.

- Fresh allowlist environment; no inherited `NODE_OPTIONS`, auth/provider/Cloudflare/Sentry/Hatchet/
  email credentials, override URLs or database admin variables. PATH contained the existing Node
  directory and system binary directories, **not** the Vite+ shim directory.
- Private HOME, XDG config/cache/data, TMP/TEMP/TMPDIR, Wrangler logs and Vite/pool cache paths.
  `CI=true`, `NODE_ENV=production`, metrics and tracking off; dotenv fallback off.
- Private root `.dev.vars` contained only dummy values; prototype `.dev.vars` was empty.
- Both actual converted Hyperdrives and every DB env URL used:
  `postgres://unused:unused@127.0.0.1:1/juno_cf_test_1e5ff98ad74345278c3d3b494a0153b9`.
  Auth/analysis HTTP URLs used `http://127.0.0.1:1`. No populated DB fallback or `:5432` appeared in
  effective worker options.
- Web effective R2 was local (`remote:false`) with the private UUID bucket; assets path was private;
  metadata binding was retained. No D1, queues, workflows, service/email-send bindings or external
  workers. Hyperdrive safety is its converted unreachable connection strings; the unsupported
  `remote` Hyperdrive field from attempt one was **not** repeated.
- Prototype effective binding was local SQLite DO `CONVERSATION_LIVE` /
  `ConversationLiveCoordinator`, with no database/provider binding or external worker.
- Both pool configs had `remoteBindings:false`, private `cacheDir`, and the same false persistence
  options documented above. Wrangler env deployment blocks were removed, metrics/observability,
  workers.dev and preview URLs disabled. Main Vite config only received private cacheDir.
  Test includes/assertions/timeouts/skips were unchanged.

The DO suite actually exercised its test-local storage. Pool source establishes no persistent
Miniflare root is selected and OS temporary storage follows private TMPDIR. Both observed workerd
processes exited normally; final private-tree handle check was empty. No SQL fixture or application
Postgres connection was introduced. Remaining private temporary artifact was
`tmp/miniflare-assets-iVqXRx`, retained for evidence; no `.wrangler` directory existed in workspace.

### Exact commands and actual results

All following commands were launched by the owned Python runner with explicit private cwd/env and
`start_new_session=True`. `NODE` below is the **existing executable**
`/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node`; `ROOT` is
`/Users/beowulf/code/demdis/juno`. These variables are presentation abbreviations, not alternate CLIs.
No package-manager executable or shim was invoked anywhere in this attempt.

```sh
NODE proof.mjs
NODE ROOT/node_modules/@sveltejs/kit/svelte-kit.js sync
NODE ROOT/node_modules/@inlang/paraglide-js/bin/run.js compile --project ./project.inlang --outdir ./src/lib/paraglide --emit-ts-declarations --strategy cookie preferredLanguage baseLocale
NODE ROOT/node_modules/vitest/vitest.mjs run --config vitest.conversation-live.config.ts
NODE ROOT/node_modules/vitest/vitest.mjs run --config vitest.cloudflare.config.ts
```

| Command | Attempts | Actual outcome |
| --- | --- | --- |
| Effective config proof | 1 | Exit 0 |
| Direct SvelteKit sync | 1 | Exit 0; private `.svelte-kit/tsconfig.json` created; empty log |
| Direct Paraglide compile | 1 | Exit 0; success log; private generated runtime verified |
| Prototype DO suite, first | **1** | **Exit 0; 1 file / 3 tests passed**, 25ms tests, 1.14s suite duration |
| Crypto suite, second | **1** | **Exit 0; 1 file / 1 test passed**, 2ms test, 358ms suite duration |
| Optimized app build | **0** | **DEFERRED / NOT RUN** as instructed |

Neither suite reported skipped tests; no retry, exclusion, assertion change, synthetic worker or
shared compiled artifact was used. The direct Vitest argument arrays are exactly the package
scripts' `run --config ...` arrays. No install/download/postinstall output appeared; direct CLI
invocation bypassed the package-manager verification/install path entirely.

**Important web warning:** the web pool logged failure to statically analyze exports because private
`.svelte-kit/cloudflare/_worker.js` did not exist. It nevertheless executed and passed the crypto
assertion in workerd. Final closure proof confirms that compiled entry **still did not exist**.
This is a real crypto smoke PASS **with that warning**, not a build PASS or a production application
worker/request PASS. No build was needed for this narrow test to execute. The DO test ran its actual
prototype worker; no application/queue/report/invite/UI/provider proof follows from either suite.

### Input identities and root before/after diagnostics

The following private input SHA-256 values remained equal to the snapshot and current root after
both tests:

| Input | SHA-256 |
| --- | --- |
| `src/lib/runtime.worker.test.ts` | `164dc62a4edfcf62b4e6b72c78d3398ff3c7fbec3f1f3c8aba5948dde0aac4a0` |
| prototype test | `40f113496a38c00bccbda807dff82571c5215af203b5dd3dee64304b3d750a48` |
| prototype `index.ts` | `acacb451195a9b37a8f84990ccee6a92c89b920af44ca59fbf35d823d84d9db9` |
| voting schemas | `1aab1869f85a9612d72229dd9f75616cb909e96f86ddfefb4b89e1b26c8e40bb` |
| voting contracts | `e10ddded1da5ab407caeed127ad1eb6459f3f167a58af261e1562948b35fadef` |

**All eight selected root files had equal before/after SHA-256 AND nanosecond mtime:**

| Selected root file | Before = after SHA-256 |
| --- | --- |
| `package.json` | `fd527b1c174dc8b11a41874ce123ccd7065ef48671a603e1b9b62ba9d90dda79` |
| `pnpm-lock.yaml` | `854da65efc9db7a9fe3b9fd9d1113e32bdcf4be6988577126b5bd65a5d5b80a9` |
| `node_modules/.modules.yaml` | `9d5dac29214902e7974f7d8822a0125e8c5690d881fd255c00461d05df09a656` |
| `node_modules/.pnpm-workspace-state-v1.json` | `e1f03228557296c6043f0c52673dbd24d711d542d225d700f1290d951fb5810f` |
| `node_modules/.pnpm/lock.yaml` | `28d24692cf000ffe455eaa7cf33c58345b69b3c639972074ec78cf3c40b951a4` |
| SvelteKit CLI | `9d2634a3aee36b0fa55994afe3bb143443f78fd4572d4e673962f1f9551689df` |
| Paraglide CLI | `2239f1d676e39c535982e82ac7c56d735e8b8d5b229dd060f547f848441d2975` |
| Vitest CLI | `39db22f579acf5639bbb17a261408debbde03f4692c0c439e77e7f13aeba74d6` |

These are **this attempt's future-stability diagnostics**, not preincident proof, a root repair, or a
claim that every shared dependency/cache file has been audited. Exact timestamps and resolved
paths are in `root-before.json`, `root-after.json`, and `closure-proof.json`.

Private override hashes:

- Web Wrangler: `f8da9cb697ec3db6b46ae94becadbdc89bab7c9a0a53ef92275c820b19df2b43`.
- Prototype Wrangler: `c9ee3c0bb808292f0ae5977aeaa93906f2f585a07e233c63764e2bd5a469a695`.
- Web Vitest config: `781a47ecfdc825f581408a16d0d36054f957089b2b619461bb2321e32e09aed8`.
- DO Vitest config: `ff8e948e22de845d1252a4b6100ca4b6483d4c8eceefbd26c75fad3d8a920d49`.
- Main Vite config: `b7948b946d4c517126d30d8c1eb77436a0b1b35a558d9ad850111d1ba23e75e3`.

### Owned resource closure

PID=PGID groups: proof **42751**, sync **43009**, compile **43350**, DO suite **43515**, web suite
**43916**. Both suites' process inventories observed actual installed workerd binaries (DO PID
43794, web PID 43958), plus esbuild. Every command exited 0 with **zero remaining group members**;
no termination signal was needed. A final independent `ps` check found all five groups empty.
`lsof -nP -F pft +D <fresh-private-root>` returned **1**, empty stdout/stderr: no open private-tree
handles were reported. All normal runtime/process closure preceded any possible cleanup.

The fresh private tree/logs were **preserved**, not deleted, for review of both the PASS and missing
entry warning. No root source-app edit, package-manager invocation, database/admin command,
Docker action, provider call, app server, browser/auth interaction, port/name kill, shared-state
repair or commit was performed. Existing services/ports 5173/5183/5184 were not used.

Evidence under the fresh private root: `logs/{config-proof,sync,compile,conversation-live,web}.log`,
`effective-config-proof.json`, `input-manifest.json`, `dependency-links.json`, `excluded-paths.json`,
`safe-env.json`, `run.json`, five `*.result.json`, `root-before.json`, `root-after.json`, and
`closure-proof.json`. Owned helper scripts retained at `/tmp/juno-cf2-{prepare,run,close}-01a14f35.py`.
