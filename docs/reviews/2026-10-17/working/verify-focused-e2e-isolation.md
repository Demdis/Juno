# Independent focused E2E isolation review

## Verdict: READY_FOR_OWNED_SMOKE — source and memory gates only

The remaining semantic review was completed on the same Candidate. No concrete safety defect was found in the owned-resource execution boundary. The normal whole-unit gate is green. This is permission for the parent to consider a separately authorized, fresh owned-resource smoke, NOT evidence that real resources, actual Hyperdrive/Miniflare behavior, application readiness, teardown, or E2E acceptance have passed. Actual resource execution remains CLOSED to this reviewer.

Candidate: `/var/folders/_7/px5lzgc975df7638q14ctdmw0000gn/T/juno-release-j87acj6_/candidate`, HEAD `b865449219fe04c546650c62bf36c90fb40041e2`.

Private evidence: `/tmp/juno-independent-isolation-review-01`. No candidate fixes, new agents, application builds/servers, real PostgreSQL connections, migrations, Docker commands, reachability probes, application E2E, provider jobs, or mail were performed. The only browser execution was the authorized normal unit suite's managed Chromium project with doubles. Source was inspected through private reads and derived control-flow descriptions; public descriptions contain no literal credentials or database queries. The assigned report is the only intentional Root write.

## A. Actual controller, ownership, and cleanup

Reviewed `scripts/test-e2e.ts:27-290`, `scripts/lib/e2e-resources.ts:39-105`, `scripts/lib/e2e-lease.ts:14-75`, and `scripts/lib/e2e-runtime.ts:18-287,322-375`.

The normal adapter object binds real implementations, including resource execution, workspace creation, local socket validation, free-port allocation, and database preparation. The executable main guard distinguishes ordinary imports from CLI execution. The owned-resource opt-in is checked before work. The call sequence is argument validation, offline/config checks, local socket check, private workspace, new nonce-derived identity/password, cached image inspection, create, durable receipt, start, exact inspection, lease/private runtime file, preparation, test-mode build, then Playwright. The real adapter path does not depend on a unit FakeOps implementation. The legacy exported `requireApplicationBindingProof` denial helper is not the operational application's proof implementation or a missing controller callback; global setup uses the actual HTTP proof path.

Docker commands receive the pinned local Unix endpoint explicitly in their constructed environment, including setup inspections and cleanup. There is no context switch, remote endpoint fallback, inherited context configuration, image pull, prefix discovery, prune, or shared-stop operation. Creation uses the resolved image ID with pull disabled and an ephemeral loopback PostgreSQL publication. Its volatile storage is not a host data bind. Inspection rejects additional/non-owned identity, unexpected publication, and nonpermitted mounts before proceeding.

Fresh control and organization database names are distinct and nonce-bound. Lease validation requires exact protocol, loopback host, decimal port representation, database path, credentials, and absent query/hash overrides. App and fixture URL pairs must match exactly. Inspection ties the lease to the exact receipt, image, run label, publication, and mount state. There is no fallback to existing database URLs or the local development migration loader.

Private files are exclusive-created with mode 0600; workspace subdirectories are created with 0700. Private reads reject unsuitable owner/mode/type, links, excess size, and mismatched manifest location. The CLI sets a restrictive umask before workspace work. Credentials are generated rather than copied from either worktree. Raw child output is confined to private logs.

Cleanup is in the controller's finally path. With a lease, it validates the private lease, exact creation ID, and live inspection before forced removal of that exact ID. Before a lease exists, it uses the private creation receipt and rechecks ID/image/run label before removal. Failed/ambiguous creation without a validated ID is not recovered by searching Docker: an unidentifiable created resource can remain retained on failure. That is a bounded failure/leak possibility, not authority to clean unrelated resources or a successful-teardown claim. Cleanup refusal is reported as failure.

The child executor creates detached child groups and sends termination/escalation only to the negative PID of its own spawned child. It does not target group zero, all Node processes, or Root's runtime group. Signals abort the owned execution path; escalation is bounded to that same child group. Failed group termination cannot justify broader cleanup. Driver shutdown and exact container cleanup remain separate operations.

## B. Playwright startup ordering and actual preparation

Reviewed `scripts/test-e2e.ts:135-160,226-264`, `scripts/lib/e2e-setup.ts:11-85`, `playwright.config.ts:13-63`, and `tests/e2e/global-setup.ts:5-23`.

The critical startup ordering is correct: **controller preparation completes before the build and before Playwright is spawned**. PostgreSQL readiness, organization database creation, both explicit-URL migrations, source fixture loading, and both marker writes therefore precede Playwright's webServer readiness wait. This review does NOT assume globalSetup precedes webServer startup. Global setup's role is the later application-binding proof before test/auth mutations.

Preparation reads and validates the private lease and live container before constructing the first PostgreSQL driver. It repeats ownership checks around readiness and subsequent durable setup phases. Migration calls use the normal explicit-URL Drizzle migrator and the existing source migration directories, not `db:migrate:local` or an environment loader. Whole source migration 0022 is preserved; no rewritten/split migration is introduced. Setup clients close in finally; abort handling is confined to those clients.

Normal Playwright configuration reads the private manifest, validates its parent environment and public binding configuration, and validates container inspection before exporting the config. URLs and ports derive from the lease, not inherited base URLs or development defaults. Both webServer entries disable reuse. Their normal commands enter the project controller's webserver role; that role revalidates ownership before starting Wrangler or the embed host. CLI selection accepts focused spec/grep inputs but rejects alternate config, baseURL, output, and other unrecognized override channels.

Global setup has no credential fallback and does not migrate or bootstrap users. It rechecks ownership/environment and sends a direct bounded proof request without browser cookies, rejects redirects/failure/noncanonical responses, and requires the boolean proof before test execution. Fixture URLs and the two actual Hyperdrive local-connection override values are generated from the same lease URLs.

## C. Environment, Vite/Kit, and outbound boundaries

Reviewed `scripts/lib/e2e-runtime.ts:124-217,289-320,348-375`, `scripts/lib/e2e-config.ts:8-96`, `scripts/test-e2e.ts:58-72,141-160,226-264`, and `vite.config.ts:13-100`.

Build and parent Playwright environments are newly constructed rather than inherited. The build does not receive database URLs, the runtime lease token, or the full lease. The parent receives a private lease path, not credential-bearing runtime values. Both use private HOME/TMPDIR, disabled Corepack network access, and GIT_OPTIONAL_LOCKS=0. Parent/child allowlist validation rejects unexpected additions and mismatched expected values. Report output remains in the private workspace; no full lease is returned to reporters.

Wrangler receives its own newly generated private env file plus both exact Hyperdrive local connection overrides. Its runtime auth secret is fresh. The local mode, private HOME, private persistence path, explicit env file, and disabled dotenv loading do not reuse Root authentication or dotenv files. Public configuration inspection rejects remote and external provider binding classes; no worker/provider setup task is scheduled by the controller.

In Vite test mode the Sentry plugin factory is on the unselected branch; merely disabling source-map upload is not the protection. Vite dotenv discovery is disabled, and the inline SvelteKit supplement separately points Kit env discovery at an owned empty directory. The helper verifies directory ownership, permissions, non-symlink type, expected private location, and emptiness. It permits ordinary MODE=test unit configuration without an E2E lease to create only a private empty configuration directory; that does not grant resource authority. E2E entry/config/setup still require the lease. Normal non-test configuration is unchanged by the conditional supplement. The passing existing AST tests bind normal-mode plugin order/options and Paraglide behavior to the approved semantic preimage rather than replacing it with the changed AST's hash.

The existing runtime Sentry enablement predicate also excludes test mode and building. No Sentry initialization or provider resource was needed for this review. The new guards do not alter the Root Node adapter runtime. Fresh runtime secrets are absent from the compilation environment, so the new private runtime env file is not a static-client env source.

## D. Endpoint and existing hook ordering

Reviewed `src/routes/__dev/e2e-ownership/+server.ts:5-24`, `src/lib/server/e2e-resource-ownership.ts:12-44`, `src/hooks.server.ts:113-175`, the targeted auth/client factory path, and installed `better-auth/dist/integrations/svelte-kit.mjs:9-21` without initializing them.

The proof helper rejects non-test mode, a noncanonical host, and a missing/malformed token before calling its environment callback. Token comparison is length-checked and constant-time. Only after token validation does it validate the expected lease, read the **actual** two platform Hyperdrive connection strings, and compare both exactly against their owned expected application URLs. Driver callbacks occur after that comparison. The route then reads a parameterized marker from each actual target and requires both marker values. Its response is a boolean on success or 404, with no token, URL, lease, identity, or fixture details. It does not create users, sessions, memberships, or other application records. Non-test production rejection precedes driver callbacks.

The existing application hook constructs lazy auth/database wrappers, but only calls session lookup when a session cookie exists. The proof request supplies none. The installed SvelteKit auth handler routes non-auth paths directly to resolve; this endpoint is not an auth path. Thus the cookie-free proof path does not run an auth mutation/session lookup before endpoint ownership proof. Existing in-memory cookie setup is not a database write.

Strict actual-URL equality can still reject a real Wrangler/Hyperdrive proxy representation. That remains an expected **owned-smoke uncertainty**, not a reason to weaken matching to arbitrary localhost and not a runtime-certification claim.

## E. Memory and normal unit gates

The previously completed independent scoped invocation remains **104 passed / 5 files passed**, once only. It was not repeated. The specs exercise real validation, lease I/O, environment constructors, actual controller with injected command/setup dependencies, real cleanup functions, AST guards, and the real endpoint with doubled drivers. In particular, controller and cleanup tests do not replace the implementation under test with a generic paper controller; endpoint tests invoke the route and can reject mismatched actual bindings. The doubles deliberately do not establish real operational success.

After the semantic review, one normal pinned **pnpm test** invocation ran with no project restriction, test reordering, retry, repair, or skip alteration. It used private HOME/TMPDIR, the designated cache/tool pins, network-disabled Corepack, GIT_OPTIONAL_LOCKS=0, and the existing managed Playwright browser cache. PostgreSQL/provider opt-ins were absent.

**Measured result: exit 0; 147 files passed, 16 files skipped, 163 total; 1309 tests passed, 84 skipped, 1393 total.** Twenty file result rows contain skipped tests, of which sixteen are wholly skipped; the skipped-row test counts sum to 84. These are the normal default opt-out database/integration guards, not checks executed against real PostgreSQL. The new configuration unit guards passed as part of this ordinary run. No historical HTTP failure recurred. Their earlier cause remains UNKNOWN/OPEN; this green run does not retroactively explain them.

Lint/format/type checks were not repeated: the 17 scope hashes were already bound to the author's final captures, which report zero type errors and four existing warnings.

## Preservation and attribution limits

The established immutable baseline reference remains `/tmp/juno-independent-1622.xUH6Np/fresh-before.json`, SHA-256 `4eebd073d628713ba6f030b19596225c62c7a9a2ce2a9ae823272f8655e44fbd`. All 146 baseline paths matched before/after the scoped run. Expanded Candidate status is 163 paths: 146 baseline plus 17 infrastructure paths, with zero intersection. All nine frozen Root schema/migration paths matched. Those proven gates were not repeated before semantic reading.

Candidate HEAD, raw index, 998 staged entries, complete captured status, and changed-file hashes are identical before/after the **whole-unit** run. Consequently the established Candidate baseline/scope binding remains intact. The reference binary index matches exactly. The earlier separate serialized-entry hash mismatch is a measurement-representation limit, not evidence of a different index or a new mutation; exact same index bytes imply the same index entries. No additional index forensics or repair was done.

Root HEAD/index/staged entries were unchanged through the earlier scoped-test interval. **They changed during the later whole-unit interval.** Root status/file captures also show concurrent changes in the working plan, existing dev-cli tests/source, two moderation helper files, and existing localization files. No frozen schema/migration path appears among those observed byte changes. This review's command ran normal tests in Candidate and issued no direct Root mutation/reset/commit command. That does not establish the actor behind the newly observed Root changes. Whole-interval Root preservation must NOT be claimed. Exact private before/after captures are retained for the parent.

The parent explicitly attributes the previously observed working-plan update to the parent's own edit; that attribution is now KNOWN for that update. Historical sixteen-entry Root index drift in the other author interval remains UNKNOWN. Do not transfer the known plan-edit attribution to historical index drift or to other later changes. Earlier flow/card-form.svelte.spec.ts drift remains separately historical. Root runtime and saved auth/browser state were not inspected, changed, or given a byte-equality claim.

## Remaining execution authority and open process limits

Only the parent may separately authorize and perform one focused normal owned-auth smoke after this source review. Its purpose includes proving actual local runtime binding representation, readiness, application behavior, and teardown. This report does not assert any actual E2E acceptance, full-ticket completion, release readiness, or report-management implementation. The later report slice remains separate. No policy choices for unrelated slices were made.

Prior privacy/process deviations remain OPEN. The earlier review surfaced private handoff prose in a discovery response and a tool parsing diagnostic; neither is erased by this completed semantic review. CLI output in this continuation was shell-redirected privately before execution; a targeted missing-file analysis attempt failed privately and was not retried as an application run. There is no overall privacy-clean or shared-Root-stable claim.
