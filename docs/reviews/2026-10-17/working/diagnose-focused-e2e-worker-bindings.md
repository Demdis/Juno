

### Worker binding provisioning boundary — read-only investigation in progress

Scope: trace fresh owned host credentials to normal Wrangler worker bindings and request-time platform.env; inventory mandatory local auth bindings; verify a supported private injection mechanism using installed public help/types/source. No controller entry eight, resource activity, source/config/guard edits, cache investigation, or Root secret reads are authorized. Actual controller entries remain seven; cases remain zero. Prior cleanup and source preservation evidence is retained.


### Final read-only boundary diagnosis and source-owner proposal

**Status: DESIGN_ONLY; no source/config/guard changes or controller entry eight.** Actual controller entries remain seven; application cases remain zero. No SQL/auth/browser/build/server/provider/resource action or historical review rerun occurred. Only supported public installed Wrangler help and narrowly scoped static/pure source inspection were used. No private SDK functions/imports, loader, fake lease, configuration copy, Root secret read, or host-env dump was used. All command captures and evidence are private. Cache investigation was not duplicated.

#### Proven ownership chain and exact loss boundary

1. `runtimeVarsFile`, `scripts/lib/e2e-runtime.ts:580`, constructs an explicit six-key worker record from fresh owned data. The auth secret is generated with `nonce` at `:584`; lease values/origin/marker form the other fields. It does not read or forward the whole host environment. `writePrivate` serializes a private dotenv-format file under the owned private directory, with value escaping and mode 0600.
2. `runController`, `scripts/test-e2e.ts:153`, creates that runtime file. `runOwnedWebServer`, `:239`, uses the standard normal Wrangler CLI and passes the existing explicit file with `--env-file` at `:256`. There is no need for another secret file, secret-bearing argv, or a copied worker configuration.
3. The same launch receives `childEnvironment` at `:264`. Its common definition at `scripts/lib/e2e-runtime.ts:218` sets `CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV` to false at `:233`. That deliberate generic suppression is carried into the Wrangler app child, not just build/embed stages.
4. Installed Wrangler **4.123.0** publicly advertises `dev --env-file`. Its normal CLI middleware loads the explicit file into the CLI's `process.env`. Separately, `getBindings2` calls `getVarsForDev` to create actual worker variable/secret bindings. In `getVarsForDev`, explicit env-file paths skip automatic `.dev.vars` discovery. However, even explicit dotenv files are read for worker bindings only when the boolean `CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV` loader setting permits it. The current false setting blocks this path. `CLOUDFLARE_INCLUDE_PROCESS_ENV` is a separate opt-in, default false, so host-process values are not automatically copied back into worker bindings. Both settings use the installed boolean-variable factory; the literal false setting is respected.
5. Thus `--env-file` is **not merely a CLI-env mechanism in all circumstances**: it is a supported worker-binding mechanism when its loader is enabled. In this invocation it populated the CLI side, while the common child flag suppressed the separate worker-binding conversion. This is the exact owning provisioning boundary, not an application guard defect.
6. Actual entry-seven evidence corroborates the source trace: the retained owned runtime file was mode 0600 and had all **six expected nonempty fields**. The app's binding banner had the two Hyperdrive bindings but none of the six runtime fields. At request time `authenticationHandle` assigns its env from `event.platform?.env`, then rejects absent/falsey `BETTER_AUTH_SECRET` at `src/hooks.server.ts:138-139`. Repeated readiness HTTP 500s and zero cases are consistent with that boundary. This finding supersedes only the earlier “provisioning loss boundary unproven” qualification; it does not rewrite the failed run or claim a tested repair.

Installed evidence locations: public `wrangler dev --help`; `node_modules/wrangler/wrangler-dist/cli.js` symbols `createCLIParser`, `loadDotEnv`, `getVarsForDev`, `getBindings2`, `toVarBinding`, `getBooleanEnvironmentVariableFactory`; public declarations under `node_modules/wrangler/wrangler-dist/cli.d.ts`. Installed private functions were inspected, never invoked or imported. Exact passages/line provenance remain in the private evidence.

#### Complete bounded auth/local-test worker binding inventory

Preserve this existing six-key whitelist as a unit, rather than fixing only the first missing secret:

- `BETTER_AUTH_SECRET`: fresh nonempty owned auth secret; mandatory fail-closed hook requirement. Never borrow Root/shared credentials.
- `BETTER_AUTH_URL`: the current owned app origin; although auth has an origin fallback, isolated execution should preserve this explicit lease-derived value.
- `DEV_ROUTES_ENABLED`: enables the intended synthetic/local fixture routes in the non-development test build; derived locally, not inherited.
- `JUNO_E2E_LEASE_TOKEN`: current fresh lease token.
- `JUNO_E2E_EXPECTED_LEASE`: the existing serialized owned-lease proof shape.
- `JUNO_E2E_MARKER_HASH`: current owned marker hash.

Also mandatory to the controlled database flow: existing **`CONTROL_HYPERDRIVE` and `ORGANIZATION_HYPERDRIVE`** bindings, each targeting its own freshly owned database. Their existing exact URL and marker predicates remain unchanged and must both pass before auth writes. Do not turn direct `CONTROL_DATABASE_URL`, `ORGANIZATION_DATABASE_URL`, or `DATABASE_URL` fallbacks into worker-binding substitutes.

Auth/local-test dependency inspection covered the hook, auth factory, development-route gate, development auth, auth email helper, database-env resolver, and platform binding types. `PLATFORM_ADMIN_USER_IDS` is optional and must not synthesize real admin identities. `RESEND_API_KEY` / `AUTH_EMAIL_FROM` are optional external-mail configuration, not missing local-auth prerequisites; leave external mail unconfigured and do not exercise sends. `CLOUDFLARE_ACCESS_AUD` / `CLOUDFLARE_ACCESS_TEAM_DOMAIN` are optional deployment access configuration, not fresh local-test inputs; do not enable the external access path. Provider/analysis/R2/job secrets are not auth smoke prerequisites and must not be introduced. Existing Wrangler-provided assets/version bindings remain owned by the existing public configuration, unchanged. MODE=test/build factory exclusions remain build controls, not additional auth secret bindings.

#### Preferred supported public mechanism and minimal future hunks

**Prefer the existing explicit private `--env-file`, with its worker-loader enabled only for the normal owned Wrangler app child.** The installed loader uses the provided file list instead of automatic default dotenv paths and skips automatic `.dev.vars` discovery when that list is present. Therefore enabling the explicit import does not require Root dotenv access or a global/production environment expansion. Keep both existing empty dotenv sentinels empty; keep build/embed suppression intact.

Proposed bounded hunks, not implemented:

1. `scripts/lib/e2e-runtime.ts`: introduce a small role-specific Wrangler invocation/environment boundary (proposed `wranglerEnvironment` or equivalent paired command builder), derived from the existing finite `childEnvironment`. Enable `CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV` only for the app-Wrangler stage with exactly one verified owned canonical `--env-file` path. Retain the normal setting for all other roles. Do not enable `CLOUDFLARE_INCLUDE_PROCESS_ENV`; retain its default false/absence and reject any attempted broader process import. Preserve `validateChildBindings` and both Hyperdrive targets exactly. The existing `runtimeVarsFile` generation/serialization can remain unchanged; add only bounded key-set/nonempty/ownership/permission checks if needed for a named preflight error.
2. `scripts/test-e2e.ts`, `runOwnedWebServer`: select that boundary only in the existing normal Wrangler app launch, retaining its config, command, endpoint, loopback port, private persistence location, file argument, credentials, and cleanup ownership. No hook, auth factory, spec, adapter, source worker config, parent/browser environment, or global Wrangler config changes.
3. In that same owned-Wrangler role, include the independently established **`CLOUDFLARE_CF_FETCH_ENABLED=false` literal**, not numeric zero. This integration requirement is supplied by the separate `diagnose-focused-e2e-miniflare-cache.md` investigation, not independently re-researched here. It disables CF cache read/fetch/write behavior and selects fallback metadata. A path override is not a substitute. Extend to the build child **only if the existing SDK-consumption evidence establishes that build actually consumes Miniflare**; do not inject it indiscriminately into the exact browser/Playwright parent environment. Update only the corresponding stage-specific environment key contract. Historical external fetch/writer attribution remains unobserved, and the original two unapproved paths remain historically unapproved.
4. `scripts/lib/e2e-runtime.spec.ts` (and the owning normal launch-contract tests, if separate): add focused author-phase tests for role-specific toggles and exact key sets; explicit owned file required; no secrets in argv; no whole-host/Root-secret inheritance; six generated fields nonempty and private; empty sentinels retained; build/embed/browser roles unchanged; literal CF-disable setting only in consuming roles; both Hyperdrive values and ownership validation unchanged. No tests were run now.

A future public normal Wrangler metadata/type-generation check, against the actual owned configuration and explicit file, can check binding **names only** before resources are authorized. It must not import private binding functions, fabricate a lease, copy global config, print values, or start a worker. Any later actual smoke still requires its own authorized execution and must retain strict URL/marker proofs before auth writes. Source-level tests are only author-phase regression proof, not runtime acceptance.

#### Alternatives and tradeoffs

- A standard private `.dev.vars` can populate local worker secrets even when generic dotenv fallback is disabled, but only when explicit env files are omitted and discovery is anchored beside an already owned worker config. It is inferior here: the explicit private file already exists, and introducing a config-adjacent file must never require Candidate/Root dotenv writes or a convenience config copy. No such file was written/read in Root.
- `--var` is public but places secrets in argv and is rejected for this task.
- `CLOUDFLARE_INCLUDE_PROCESS_ENV=true` is rejected because it forwards the whole CLI environment and defeats the finite worker-binding whitelist.
- Embedding secrets in a configuration copy broadens scope and mixes public config with credentials; unnecessary and rejected.
- Installed `wrangler dev --help` does not advertise a dedicated `--secrets-file`; do not substitute another command's upload/deploy flag.

#### Evidence qualification and retained limits

This is a source-proven design proposal, **not an executed repair or runtime PASS**. No entry eight, resource creation, SQL/auth/browser/provider operation, cache investigation, or source/test/config mutation occurred. Earlier entry-seven cleanup remains container absent on the same reachable pinned daemon, nine groups absent, three ports closed. The historical 164/146/9 source, approved HEAD/branch/index/status/998-entry and short-TMP/default-zero/error-policy proofs are retained; they were not rerun as a broad audit here. No saved-state equality is claimed. Existing privacy/process/HTTP/root-drift, dependency/external/transient and historical installation limits remain OPEN, including the original unapproved cache differences and unobserved external-fetch attribution.

Private research, installed public help, exact source-derived facts and fresh-owned-file key evidence: /private/tmp/jb-xl9bgrje
