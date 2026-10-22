# Independent participant replay review

**Verdict: FIXCONFIRMED — scoped replay regression only; full suite is not green.**

Reviewed 2026-10-18. Read AGENTS.md, development, conversation-voting and access-control guidance. Application review limited to the actual diff and relevant surrounding code in `src/lib/server/repositories/participant-conversation.ts` and `participant-conversation-provenance.spec.ts`. No application fixes, primary database changes, browser work, builds or commits.

## Refutation findings

- **Ownership and identity:** `participant-conversation.ts:1289–1321` binds the receipt to trusted organization/conversation, current participant or same-organization direct merged aliases, exact submission ID, subject type, subject/card ID and normalized answer SHA-256. The alias query matches the existing `getState` model at lines 584–598; it does not accept browser-selected aliases. Fingerprinting includes the answer kind and retains existing normalization (lines 164–191). No new fingerprint semantics.
- **Replay versus stale:** lines 1322–1330 recognize a committed receipt before inactive/stale-card and statement eligibility checks (1343–1383). A changed payload or foreign receipt cannot satisfy that predicate; those requests retain prior stale/validation/conflict behavior. In particular, a changed answer to an already-traversed card remains `recovered`, not necessarily a thrown idempotency conflict. This is compatibility, not stronger new conflict handling.
- **Canonical state:** both early replay (1326–1328) and catch replay (1515–1520) perform a fresh `getState`, preserving participant/options. They do not return the earlier possibly precommit state or accept a client next-card choice.
- **Writes/provenance:** the new fast path is select-only. Original receipt/vote/metadata transaction construction and attribution snapshots remain unchanged. Tests compare complete receipt, vote, metadata and first-touch rows before/after replay and mismatch attempts (`participant-conversation-provenance.spec.ts:261–285, 309–317, 347–440`).
- **Catch safety:** lines 1515–1520 reuse the same strict predicate, replacing the weaker organization/conversation/ID/fingerprint-only match. A foreign participant/card receipt cannot newly turn an error into replay. Existing catch fallback at 1523–1541 can still recover when canonical state advanced; it is unchanged. The existing try scope also includes postcommit analysis finalization (1477–1485): an error there can be classified as replay after the durable receipt exists. This predates the fix; this review does **not** claim all unrelated errors necessarily propagate.
- **Tests not weakened:** existing real concurrent `Promise.all` and exact sorted `['accepted', 'replayed']` assertion remain intact at `participant-conversation-provenance.spec.ts:331–335`. New sequential acceptance/replay and ledger queries use actual Postgres. The deterministic stale-read case at 370–380 mocks only the first `getState` result, then checks a second real state read. Mismatch/current-card conflict, foreign participant, conversation, tenant and direct merged alias cases occupy 383–440.

No new production defect identified in the scoped change.

## Independent execution evidence

Inspected the released ignored `.dev/idempotency-unit-driver.mjs` before running. It creates new random UUID database names only after checking absence, records successful creation ownership, verifies `current_database()` before migration/fixture writes, supplies explicit control/organization environment URLs to all children, rewrites private `.dev.vars` and Hyperdrive targets, uses a private working copy/cache, and drops only successfully created names. Maintenance connection is loopback `/postgres`; root `.dev.vars` is loaded internally, never printed. SQL fixture screening found no connection-switch/external execution directives. No running application process or existing application database was changed.

Executed `env -u JUNO_E2E_LOCAL_ADMIN_URL node .dev/idempotency-unit-driver.mjs`.

- Artifacts: `.dev/idempotency-unit-0d32e652-2167-43d5-9c25-001b037fcf47/{run.json,vitest.log,vitest-results.json,snapshot.json}`.
- Base HEAD: `15daacbb5e973af9bec81a4814aba90e7c93c474`; private snapshot SHA-256: `0bbde3ed80f53939585bd1ad1bae6e4d703a2a6ef9bd032bab54ce7ea93e126a`.
- Reviewed implementation SHA-256: `583a5e43f130b7be4f6631939c75b62141b83bfa9326c8926b9d478b401e4ffd`; provenance spec: `77baa39551d6f256b310902180dfd60f4797c87ef9682befe06475717154ed1e`. Both match the author f62a7aeb snapshot and current root files after execution. Thus concurrent localization changes did not change the two covered files.
- Both migrations and private SvelteKit sync exited 0. Focused server run: **9 files passed, 48 tests passed, 0 failed, 0 skipped/pending**, including all **4 provenance tests**. Vitest duration 5.20s. JSON results independently checked.
- Owned databases: `juno_unit_0d32e652216743d59c25001b037fcf47_control` and `_organization`. Both dropped; `noOwnedDatabasesRemain: true`.

## Limits / remaining gates

- These are 48 passing tests in a Postgres-backed focused run, **not proof that all 48 individually exercise real SQL**. Dispatch/event boundaries are mocked in the provenance spec; the stale-read race is deliberately simulated. The concurrent assertion is real but does not force a specific catch-path schedule. Catch ownership was additionally reviewed statically and exercised through mismatched ID insert conflicts.
- Cross-conversation negative coverage uses a stale/inactive path rather than forcing a same-tenant cross-conversation insert collision. Tenant mismatch also changes participant/card. Predicate dimensions are independently evident in production SQL, but not every dimension has an isolated forced catch test.
- Direct alias behavior is tested; concurrent/chained account merges are not independently proven by this change. No new alias model is introduced.
- Equality of fresh states is tested in deterministic fixtures, not arbitrary randomized adaptive-card selection. The server does make the required fresh query.
- Full isolated prelocalization result remains the coordinator-reported **987/997 passing**, with the reported accepted/recovered concurrent ordering failure; this review did not rerun that suite or independently reproduce its HEAD history. Focused success does not close other failures or certify the ongoing localization version. No E2E, browser/auth, build, locale or broader schema review performed.
