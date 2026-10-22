# Focused E2E Docker endpoint fix

## Disposition

**READY_FOR_INDEPENDENT_DOCKER_ENDPOINT_FIX_REVIEW**. Source and memory verification only; no E2E approval or resource execution authorization follows.

Candidate HEAD: b865449219fe04c546650c62bf36c90fb40041e2. Private evidence: /tmp/juno-endpoint-fix. No commit.

## Contract and bounded changes

The standard explicit DOCKER_HOST is read once by requireLocalDockerSocket. Only an absolute local Unix endpoint is accepted. Unset input retains the old fixed Unix default; supplied empty, malformed, remote, relative, hostname, credential, query/fragment, encoded, control/NUL and ambiguous path inputs fail closed without default fallback. realpath canonicalizes the selected path and stat.isSocket verifies that canonical target. No socket creation, chmod, linking or Docker configuration/context change occurs.

The captured canonical endpoint is carried in RuntimeLease and the private creation receipt/bootstrap record. OwnedLease remains the database/application identity contract: Docker transport is not added to application identity data. Image inspection, creation, start, bootstrap inspection, preparation ownership inspections, Playwright config inspection and exact-ID cleanup all use the pinned endpoint. Strict parent environment validation compares against that lease endpoint. Private Docker environments do not inherit global DOCKER_CONTEXT. Changes to ambient DOCKER_HOST/context cannot redirect the in-flight controller or cleanup. Cleanup also rejects disagreement between its base environment and the private lease endpoint.

Creation receipt, image, nonce label, exact created ID, identity reinspection and non-aborted cleanup guards remain. Bootstrap cleanup additionally checks the receipt endpoint. A failed endpoint during cleanup is caught as refusal; private creation/lease/log recovery evidence is retained. There is no daemon fallback, enumeration, broad sweep or name-based cleanup.

Endpoint/environment is omitted from build, browser metadata preflight, application and embed child environments; browser metadata retains the same public Chromium selection and canonical read-only cache checks. Parent Playwright needs its endpoint for config/setup ownership inspection, not browser configuration. The serialized application expected lease excludes both infrastructure-only cache and endpoint fields. Shared cache remains outside cleanup and read-only. Setup Docker inspection now also excludes the cache key. No DB/Hyperdrive, dotenv, Sentry, CLI, credential isolation or ownership guard was relaxed. Chromium channel remains unchanged.

Actual changed paths (eight existing infrastructure paths):
- scripts/lib/e2e-config.spec.ts
- scripts/lib/e2e-lease.spec.ts
- scripts/lib/e2e-lease.ts
- scripts/lib/e2e-resources.ts
- scripts/lib/e2e-runtime.spec.ts
- scripts/lib/e2e-runtime.ts
- scripts/lib/e2e-setup.ts
- scripts/test-e2e.ts

## Actual gates

- Normal five-file server-project memory invocation: **139 passed, five files passed, zero failures**. This retains the existing 113 cases and adds 26 endpoint cases (including an additional cleanup phase). No skipped cases or assertion removal. Existing metadata/environment assertions are adapted to omit unnecessary Docker transport from metadata/application children.
- Cases cover alternate canonical socket metadata, unset legacy default, invalid/remote/missing/non-socket inputs, no fallback or Docker execution on rejection, strict endpoint disagreement, and all controller lifecycle phases using the same alternate endpoint despite changed ambient host/context. Endpoint-unavailable cleanup retains private recovery evidence and makes no removal/fallback call. All Docker operations here use memory doubles, not daemon calls.
- Scoped Prettier write and final check: pass for all eight paths.
- Scoped ESLint: pass.
- Normal project types: **zero errors, four existing warnings**. Existing Vite future-loader warnings remain visible in private output; not suppressed.
- Initial new-code memory/lint/type failures: **zero**. No retry-to-green, whole-suite rerun, failure suppression or metadata/browser/daemon execution was needed.

Checks used the explicit pinned Node bin plus the approved tool bin and standard OS bins in child PATH, private HOME/TMPDIR, designated Corepack cache with network disabled, and GIT_OPTIONAL_LOCKS=0. All CLI stdout/stderr was redirected before execution; private helpers/captures use restrictive permissions. No production environment constructor was modified to compensate for helper PATH omissions.

## Source protection and evidence binding

Before capture matches the **FINAL cache-fix final-after.json** Candidate snapshot exactly, not the pre-cache image. Full before/after 163-path hashes and status, HEAD, raw binary index copies and NUL stage-entry serialization are retained. Candidate remains the same 163-path set; HEAD, raw index, entry serialization, status and **998 index entries** are unchanged. Only the eight declared infrastructure file hashes differ. All **146** authoritative baseline feature files and **nine** frozen Root schema/migration references remain exact. No 0022 regeneration, splitting or application occurred. Browser-cache channel/config is unchanged.

Root source/index/HEAD/runtime and saved auth/browser state were not edited or inspected. The partial report existed before implementation; Root metadata/status/captured-file equality is true only for the measured before/after interval, before this final intentional report update. This is not historical attribution, saved-state equality or global shared-worktree stability.

Final changed-path SHA-256 bindings:
- scripts/lib/e2e-config.spec.ts: 199c708c4669c754f5db6f794edd99b89632aef5dddc54e079af0905713e4734
- scripts/lib/e2e-lease.spec.ts: 7de9a9ddc06628f1c1e76ceb049c240bb51baa457a51fef3974f5913574350be
- scripts/lib/e2e-lease.ts: 10cff62b60878bde5c5e007f6f578cf8e199c1d74d6d54eff76cdcc4f71d62f4
- scripts/lib/e2e-resources.ts: 66c1f3f72c18b439e667e1e5615fa9c04e0eeb9755b855bc6dd08124b8408269
- scripts/lib/e2e-runtime.spec.ts: 0cbed948491dadfc71f0ff7164a83a47b7e29e4fe9e06c86749f03fea82b5474
- scripts/lib/e2e-runtime.ts: 38a56cd24897bfbe40cce098414495a06fa8c7017eed634dd7676c7a19640fe7
- scripts/lib/e2e-setup.ts: fa2dcf6c8477609e3a685ee024e153b358a80fa96c379fa769654922b8a3f0c9
- scripts/test-e2e.ts: dc3e234ae38f18770f17b8cab0778886a0d48c7dc409e4bae387e304a0e5aba1

## Execution limits and open acceptance

Actual E2E/controller CLI invocations, Docker daemon commands, containers/databases, PostgreSQL connections, SQL/fixtures/migrations, app builds/servers, browser launches, provider/mail/worker jobs, installs, commits, deployments and subagents: **zero**. Controller memory tests execute injected doubles only. No Root runtime at the protected ports or saved state was accessed.

Independent source review and separate explicit execution authorization remain required. Migration chain/Hyperdrive representation, auth/feature behavior and actual resource teardown are unproven. No release, ticket completion or E2E acceptance claim. Historical privacy/process, HTTP-cause and Root-drift limits remain **OPEN**.
