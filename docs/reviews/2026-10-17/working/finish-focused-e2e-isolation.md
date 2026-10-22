# Focused E2E isolation — ready for independent safety review

## Disposition and execution limit

READY FOR INDEPENDENT SAFETY REVIEW of the implementation, not E2E acceptance. No Docker resources, PostgreSQL connections, SQL, migrations, fixture applications, application builds/servers, browsers, providers, mail, jobs, or workers were executed in this finalization. No release, commit, installation, dependency upgrade, new agent, custom loader, SDK copy, or private replacement configuration was used. Resource execution remains prohibited until the parent independently reviews and authorizes it.

The earlier owning-Vite blocker is now addressed by the specifically approved change. No next-09 feature or flow was added. Real-resource behavior, including Hyperdrive proxy representation, still requires later acceptance.

## Final source scope

The 17-path infrastructure/config/proof allowlist is:

- package.json; vite.config.ts; playwright.config.ts; tests/e2e/global-setup.ts.
- scripts/test-e2e.ts.
- scripts/lib/e2e-resources.ts and e2e-resources.spec.ts.
- scripts/lib/e2e-lease.ts and e2e-lease.spec.ts.
- scripts/lib/e2e-runtime.ts and e2e-runtime.spec.ts.
- scripts/lib/e2e-setup.ts.
- scripts/lib/e2e-config.ts and e2e-config.spec.ts.
- src/lib/server/e2e-resource-ownership.ts and its spec.
- src/routes/__dev/e2e-ownership/+server.ts.

No separate svelte.config supplement was needed: this installed SvelteKit accepts the existing inline configuration in vite.config.ts. No embed/v1/legacy loader, report UI, feature repository, worker, schema, migration artifact, settings, or translation catalog was changed by this infrastructure slice.

## Vite and SvelteKit environment discovery

The existing Vite factory now receives mode. In test mode it excludes entry to the sentrySvelteKit factory through a lazy empty plugin branch and sets Vite envDir=false. Non-test plugin ordering, Sentry options, adapter selection, and command-dependent Paraglide configuration remain unchanged.

Disabling Vite discovery alone was insufficient. Narrow installed-source inspection established that SvelteKit's get_env invokes Vite loadEnv with its own configured env.dir and an empty prefix. The inline test-mode Kit configuration therefore supplies an owned empty private directory through scripts/lib/e2e-config.ts. The controller creates empty-env under its private workspace. The helper requires an empty, non-symlink directory and private owned parent, both with matching UID and 0700 mode. It refuses a nonempty directory without reading dotenv contents. Normal memory Vitest configuration, which has no E2E lease, may create only its own private empty config directory; this grants no resource authority. E2E entry/config/global setup still require the validated private lease.

Memory tests exercised the installed Vite loadEnv and installed SvelteKit get_env against a private empty directory with a harmless sentinel dotenv file in its parent. Neither discovered that parent sentinel. No existing project/Root dotenv or secret file was read. Actual application builds were not performed.

AST tests prove the only Sentry factory call sits exclusively in the non-test branch, that the test Vite discovery guard and inline Kit environment directory exist, and that guard removal is rejected. The non-test configuration AST, after interpreting only the authorized test branches and removing the added pure helper import/mode parameter, matches the approved preimage semantic hash d36a512263a2bc5b2d3a472290ec033e5b983308f424f0fd4bfdda1b0a034273. This normalization ignores parentheses/trivia, not plugin options or order. It preserves existing serve locale-modules/build message-modules behavior. No real Sentry plugin factory, application auth factory, or database module was initialized for these AST checks.

## Least-privilege child roles

Build children receive benign pins, private HOME/TMPDIR, Git/Corepack network controls, metrics disablement, and the owned EMPTY environment-directory path. They receive no database URLs, lease path, lease token, password, authentication secret, provider credential, or Hyperdrive override. This prevents test secrets from entering $env/static/private exports through the compile environment or dotenv loaders.

Parent Playwright receives those benign fields plus the private lease PATH and pinned local Docker endpoint, never credential-bearing lease fields. Config validation refuses unrelated inherited integration variables. The exported Playwright configuration contains owned ports and normal wrapper commands, not a full lease, runtime secret environment map, token, or database URL. Reporter output cannot serialize such a map from config metadata because none is present.

The normal project controller also owns a --web-server role. Playwright invokes that role with a benign command; it reads/validates the private lease and Docker identity, then supplies runtime bindings only to the actual Wrangler child. The embed child receives only its owned port/origin plus benign fields. The wrappers handle their own child cancellation, not container creation/removal.

Bootstrap Docker allowlist: PATH, HOME, TMPDIR, GIT_OPTIONAL_LOCKS, COREPACK_ENABLE_NETWORK, WRANGLER_SEND_METRICS, DOCKER_HOST. Cleanup uses PATH, HOME, GIT_OPTIONAL_LOCKS, COREPACK_ENABLE_NETWORK, DOCKER_HOST.

Build allowlist: PATH, HOME, TMPDIR, GIT_OPTIONAL_LOCKS, COREPACK_ENABLE_NETWORK, CI, NO_COLOR, WRANGLER_SEND_METRICS, JUNO_E2E_EMPTY_ENV_DIR. Parent Playwright adds DOCKER_HOST and JUNO_E2E_LEASE_FILE. Normal test/production NODE_ENV added by tooling is permitted by validation.

Wrangler runtime additionally receives both explicit fixture URL names, both exact named Hyperdrive overrides, owned origins/ports, and lease path through the runtime environment builder. The fresh private worker env file supplies DEV_ROUTES_ENABLED, BETTER_AUTH_URL, fresh BETTER_AUTH_SECRET, JUNO_E2E_LEASE_TOKEN, JUNO_E2E_EXPECTED_LEASE, JUNO_E2E_MARKER_HASH. None is inherited from Root. Worker env values use guarded single quoting so the lease JSON survives dotenv parsing without double-quote escaping damage.

## Resource ownership and process lifecycle

The package entry no longer invokes db:migrate:local. It requires explicit --allow-owned-resources plus focused specs; fixes the normal Playwright config; forwards permitted spec/grep arguments; and rejects config/output/reporter/base-URL/debug/project/traversal bypasses. Do not invoke the resource command before independent safety review.

The Docker adapter pins a local Unix socket and private HOME, ignoring inherited remote contexts/DOCKER_HOST. Socket metadata must identify a Unix socket. The cached postgres:18 image is resolved to its exact image ID and used with --pull=never. Fresh credentials are stored in a private env file, never argument values. A new run-labelled container uses loopback ephemeral PostgreSQL mapping and tmpfs data; host/volume mounts and unexpected ports are refused. No resource/database reuse, prefix cleanup, prune, existing-service stop, or global context mutation exists.

A private creation receipt records the exact created identity. The lease validates run/container/image/label, three distinct ports, run-specific database names, exact app/fixture URL alignment, token, and marker hash. Readers require private UID/modes, bounded files, no file symlinks, one link, and exact path placement. New secret files use exclusive 0600 creation and directories are private from creation.

Failure/interrupt cleanup revalidates the receipt or full lease and the exact current resource identity before removing only that created resource. Unknown/unowned resources are refused. Process adapters use owned child groups, TERM and bounded KILL escalation, private output, and technical errors that never interpolate adapter output. Normal controller adapters are injected in memory tests; importing the controller does not execute its main entry.

## App binding proof and setup order

Public configuration must retain exactly CONTROL_HYPERDRIVE and ORGANIZATION_HYPERDRIVE; remote/external service, queue, and job bindings are refused. Runtime overrides are CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_CONTROL_HYPERDRIVE and CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_ORGANIZATION_HYPERDRIVE. Fixture and app targets derive from the same lease. Installed Wrangler source inspection established explicit env-file handling separate from default dev-vars discovery; runtime uses the supported explicit private env file and private persistence path, not a generated replacement config.

Private lease and exact Docker checks precede construction of PostgreSQL clients. Future setup uses fresh owned databases, the installed standard Drizzle migrator with explicit connections, unchanged migrations including whole 0022, and the three existing fixtures. Test-only marker tables are setup protocol, not production schema/migration edits. Ownership is rechecked at stage boundaries; clients close on abort/finally. None of this SQL has executed in this phase.

The test-only read-only endpoint requires actual MODE=test, literal loopback hostname, constant-time private-header-token comparison, and valid expected resource fields. Production/staging tests exercise the real conditional and prove zero binding/driver access. It compares both actual event.platform.env Hyperdrive connection strings exactly before constructing either driver, then SELECTs the run marker once per database using the existing connection factory. It returns only true or empty 404, never private data or errors. There is no user/session creation, mutation API, or production auth bypass.

Normal global setup requires this proof before any auth/workflow test. If Wrangler rewrites the Hyperdrive target to a transparent proxy, exact matching intentionally fails before queries. Future execution must stop and review an owned-bridge proof rather than relaxing loopback equivalence. Existing development-auth test-build compatibility is still a later runtime acceptance issue, not an implied bypass.

## Actual final checks and preserved evidence

Final focused ordinary Vitest server-project run: 104 passing tests across five specs. Scoped formatting and ESLint passed. Normal project svelte-check passed with zero errors and four existing warnings. The earlier 96-case coverage is retained, with the formerly closed Vite gate expectation updated for the specifically approved guard and a new unsafe-guard negative control. No complete suite, application build, resource, or browser check ran.

Tests cover actual controller environment construction, private modes/symlinks, invalid ownership before driver construction, Docker/CLI constraints, staged failures/abort cleanup, changed identity cleanup refusal, real endpoint guards with doubled drivers, both marker reads, sanitized errors, worker env encoding, compile/Playwright secret exclusion, installed loader behavior, and non-test AST preservation. Intermediate AST assertion failure concerned parenthesized empty-spread normalization; the expected preimage hash was not replaced with the changed AST. Earlier lint/type repairs and first-phase package-manager refusal remain historical process limits, not erased evidence.

Final-stage captures are private under /tmp/juno-focused-isolation-vite-a72. Phase-two captures remain under /tmp/juno-focused-isolation-phase2-a72. The first-phase initial snapshot omitted untracked paths; it is not retroactively called complete.

Recovered immutable baseline remains /tmp/juno-independent-1622.xUH6Np/fresh-before.json, SHA-256 4eebd073d628713ba6f030b19596225c62c7a9a2ce2a9ae823272f8655e44fbd. Final comparison of all 146 paths, actual approved-config intersection, frozen Root nine, source scope, full porcelain, HEAD, binary indexes and separately serialized entries is recorded in the refreshed final-stage preservation capture. No saved authentication/browser state was inspected or given a byte-equality claim.

Observed Root drift in prior intervals included flow/card-form.svelte.spec.ts, docs/conversation-voting.md, and working/plan-focused-e2e-completion.md. Actor/operation attribution is not established. Those files were not reset or reformatted. Do not claim all-Root cleanliness or source equality. Existing privacy/process deviations remain open. In this finalization, failed read/edit/codemode operations also returned tool-level technical diagnostics instead of being entirely private-captured. No credential/value exposure was observed, but this is an additional process limit, not a clean-process claim; passing code checks do not erase it.

## Handoff

Parent independently reviews this source and private captures first, then separately authorizes any owned-resource run. Only afterward should a focused existing smoke run establish actual Wrangler/Hyperdrive behavior and teardown. The later 09 slice may add completed-analysis setup and real report persistence/reload/auth testing; none is implemented here. A seeded completed analysis would not prove worker execution. No release or full-ticket acceptance is claimed.

## Refreshed final preservation result

All 146 recovered baseline source bytes match; the 17-path infrastructure/config allowlist intersects that baseline at zero paths. All nine frozen Root schema/migration bytes match. Candidate HEAD, binary index bytes/hash, and serialized entries match the before capture. Candidate preexisting changes in this final stage are confined to the approved Vite/controller/setup/runtime/config paths; the two new config helper/spec files are added separately.

Root HEAD matches, but Root binary index and serialized entries changed during the observed interval. Actor/operation attribution is UNKNOWN. This task did not reset or restore that shared index. The exact private before/after captures and index-entry drift summary are retained; do not claim Root index preservation. Among captured Root source/doc bytes, only this authorized report changed in the final interval. Earlier observed source drift remains historical, unattributed, and untouched.

This shared-index discrepancy is an explicit handoff limit for the parent to reconcile, not a claim that independent source safety review has happened or that resources may run. The preservation-summary.json and root-index-drift-summary.json under the final-stage capture directory are authoritative for these observed results.
