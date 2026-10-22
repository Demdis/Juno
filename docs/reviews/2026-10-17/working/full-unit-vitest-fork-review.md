# Independent private Vitest fork-policy review

## Decision

**Fork delta: CHANGES REQUIRED / UNAPPROVED. Overall full run: BLOCKED.**

Reviewed candidate `.dev/full-unit-vitest-fork-847c6d51-2e94-4abc-9fd1-56f1783c9ee2/`
against original `.dev/full-unit-browser-ownership-6c28af86-df5c-4dd8-80ab-66e0ac891a93/`.
Read the fork-policy proposal, development and browser-ownership documentation, actual driver/guard
and diffs, policy, tests, pin verification/generation/preparation code, runtime/lifecycle helpers,
installed Vitest launcher/options code, historical PG inventory and current moderation-history spec.
This is a bounded static/mock review, not a source freeze, launch authorization or native proof.

The new exception is substantially narrower than an unrestricted fork allowance, but its environment
validation does not establish the claimed child-preload invariant for non-plain option/environment
objects. The existing 34 mock successes do not discharge this finding.

## Findings

### F1 — High: inherited environment properties bypass the guard-preload requirement

`vitest-fork-policy.cjs:46–56` validates environment values by property lookup and validates only the
**number** of own enumerable keys. It then launches with an own-property spread of that environment.
The object validated is therefore not necessarily the environment handed to native fork.

A static counterexample (not executed): start from the exact accepted environment, move its
`NODE_OPTIONS` property onto its prototype, and add an own `NODE_PATH` key in its place. All expected
property lookups, including the inherited-value loop, still return the required values. The own-key
count is unchanged. There is no comparison rejecting the unexpected own `NODE_PATH` name. At line 56,
`{...options.env}` drops inherited `NODE_OPTIONS` and retains `NODE_PATH`.

The forced worker execArgv contains only the warning-suppression preload, not this private guard.
Consequently this counterexample reaches the original fork with **no guard preload**. The immediate
fork still has `detached:false`, but its unguarded worker can subsequently create uncontained
descendants. Exact entrypoint/Node hashes do not repair that containment gap.

The mock suite uses plain data objects and tests extra-key injection only without a compensating
missing-own/inherited key; it does not cover this case. This is a static code finding, not a claim
that installed Vitest normally builds such an environment. The wrapper's advertised rejection
boundary nevertheless includes these inputs and currently does not enforce it.

### F2 — High: accessors can change environment/options after validation

`vitest-fork-policy.cjs:31–56` neither restricts property descriptors nor validates a single stable
normalized launch record. `options.env` is read repeatedly; its final spread invokes getters again.
An accessor for `NODE_OPTIONS` can return the required preload during validation and return a missing
or replacement value during the final copy. An accessor for `options.env` can similarly substitute a
different object at the final read. `stdio`/`serialization` also pass checks before a later spread
can read different values. No getter/proxy/prototype tests exist in the 34-case suite.

Pinned execPath/cwd, fixed final execArgv, fresh empty args and final detached/shell overrides do
protect those particular final fields; that does **not** protect the final environment or all the
spread option values. As with F1, no malicious object or real process was exercised in this review.
A future independently reviewed candidate needs to establish the final native-call invariants;
this review does not broaden or repair the policy.

### F3 — Credential-contract limitation, inherited from the parent template

The driver does not inherit Root's environment into CLI workers, does not read Root secret files,
and does not place `JUNO_UNIT_LOCAL_ADMIN_URL` itself in the CLI environment. However,
`driver.mjs:135–136` constructs each test URL using `new URL(adminUrl)` and changes **only pathname**.
Thus username/password (and role authority) from the supplied maintenance URL are reused in the
`CONTROL_DATABASE_URL` and `ORGANIZATION_DATABASE_URL` forwarded to fork workers. No separate reduced
SQL role is created here. A statement that workers receive *no admin credential material* is not
supported. This is not a newly introduced driver regression, but it matters to that requested
safety claim. No actual URL, password, role or database connection was inspected or printed.

The browser environment is a different boundary: its explicit allowlist excludes DB/admin/auth/
provider data. That browser filtering remains byte-identical; it does not make the CLI credential
claim true.

## Confirmed delta and constraints

- Actual `diff -u` output matches the stored driver and guard diffs. Driver changes are UUID, the two
  explicit environment flags, 20→21 PG registration/reconciliation, and an additional reviewed-policy
  hash/boolean release gate. There is no pool, include, assertion, timeout or scheduling change.
- `runtime.mjs`, lifecycle, transport and workspace helper bytes compare equal to original 6c.
  Guard changes capture the original fork, remove only fork from the deny list, install this wrapper
  and then synchronize built-in ESM exports. Spawn and all remaining exec/synchronous-deny code are
  unchanged. The live ESM named binding test passed with process APIs mocked.
- Ordinary fork overloads are rejected: the wrapper requires the exact module string, explicit
  empty array and an options object. Different paths, worker paths, aliases, nonempty/omitted args,
  replacement flags/Node/cwd and normal extra options fail. No general module-path fork permission
  was added. `Object.keys` is not a complete shape/descriptor check; see F1/F2.
- On its intended plain-data path, the wrapper replaces args and execArgv with fresh controlled
  arrays and forces exact Node/cwd and `detached:false,shell:false`. The supplied execArgv cannot
  introduce eval/import/loader/extra preloads or extra conditions. Worker recursion fails the
  direct-CLI `process.execArgv` equality check, **provided the worker actually receives the guard**.
- Each accepted call rechecks regular-file/canonical-realpath/SHA for forks.js, suppress-warnings,
  Node, guard and policy, plus canonical workspace cwd. Alias/symlink drift is rejected at these
  checks. Guard/policy hashes are startup identities, with release-time pin verification anchoring
  them. These path/read/hash checks are not an atomic filesystem lock against a concurrent writer;
  the no-writers/pinned-infrastructure requirement remains necessary.
- Installed Vitest 4.1.10 `ForksPoolWorker.start()` at
  `dist/chunks/cli-api.BK8pd4xc.js:3083–3089` really calls
  `fork(this.entrypoint, [], {env:this.env, execArgv:this.execArgv, stdio:'pipe', serialization:'advanced'})`.
  Its constructor selects `workers/forks.js`. `resolveOptions` at 3731–3745 supplies the resolve flag,
  warning preload and TEST/VITEST/NODE_ENV/VITEST_MODE/FORCE_TTY overlay. Pool construction at
  3648–3667 additionally merges current/global/project env and derived/project execArgv;
  `resolveConditions` at 3747 onward derives conditions from resolved SSR config. These were read,
  not imported or run. The policy's exact Svelte conditions and Vite overlay are static assumptions,
  not observed resolved runtime options. Any additional env/flags/plugin behavior must fail closed;
  no silent widening, retry or config/pool substitution is authorized.
- The direct CLI launch still reserves/registers a separately owned detached CLI process group.
  Intended fork workers remain in that CLI group and IPC is retained by normal native fork semantics.
  Parent-owned BrowserServer/native transport remain separate: reserve before startup, register
  browser PID/API, and require browser API close, browser PG, each CLI PG, native HTTP and all sockets
  before destructive cleanup. The fork delta does not remove those conjunctions. F1/F2 prevent an
  unconditional claim that **all descendants always** retain that containment.

## Inventory and moderation-history source inspection

The new controlled CLI environment explicitly sets
`RUN_STATEMENT_MODERATION_HISTORY_TESTS='1'` and
`JUNO_UNIT_RUN_ID='847c6d51-2e94-4abc-9fd1-56f1783c9ee2'`.
Owned URL paths remain exactly `juno_unit_847c6d512e944abc9fd156f1783c9ee2_{control,organization}`;
ownership comments remain `juno-unit-owner:847c6d51-2e94-4abc-9fd1-56f1783c9ee2`.

The pinned historical analysis supplies all these 20 paths (under `src/lib/server/`):

```text
conversation-analysis-request.spec.ts
db/organization/ambassadors.schema.spec.ts
db/organization/attribution.schema.spec.ts
db/organization/conversation-numbering.schema.spec.ts
db/organization/events.schema.spec.ts
db/organization/sources.schema.spec.ts
repositories/ambassadors-overview.spec.ts
repositories/ambassadors.spec.ts
repositories/conversation-embeds.spec.ts
repositories/conversation-exploratory-analyses.spec.ts
repositories/conversation-flow-answer-summary.spec.ts
repositories/conversation-reports.spec.ts
repositories/conversation-source-summary.spec.ts
repositories/organization-sources.spec.ts
repositories/participant-account-link-attribution.spec.ts
repositories/participant-account-link-merge.spec.ts
repositories/participant-context.spec.ts
repositories/participant-conversation-attribution.spec.ts
repositories/participant-conversation-provenance.spec.ts
statement-moderation-store.spec.ts
```

Staging code appends `src/lib/server/repositories/statement-moderation-history.spec.ts`, requires
21 unique paths all present in selected source, and execution requires all 21 in reconciled results.
It does not slice/cap at 20. Current source discovery remains dynamic (including matching new UI SSR
specs); this review created no current inventory or frozen 177-file claim.

The current history spec statically expands to **18 opt-in real-SQL cases and 10 pure validation
cases**. The SQL group is skipped unless the flag is exactly `1`; beforeAll validates both owned
loopback URLs/run identity before clients and checks both database owner comments before fixtures.
SQL cases include scoped repository/ACL success/denial, immutable content/history/votes, rollback
with temporary SQL constraints and append-only guard rejection. They are not mocks of repository SQL;
they do use upstream trusted identity/grant inputs, not HTTP/cookie authentication. The ten pure
cases likewise were **NOT EXECUTED** here: importing this spec would import Vitest/application code,
which is outside this review's permission. Counts are source inspection, not coverage results.

## Evidence actually executed in this review

Only direct pinned Node with `env -i PATH=/usr/bin:/bin`:

1. Existing `policy.guard-test.mjs`: **34 PASS, 0 FAIL; realForks=0, vitestImports=0,
   browserLaunches=0**. Launcher originals were mocked, including for actual guard/ESM-sync checks.
2. Existing `verifyPins()`: **274/274 match**. The candidate pins include the unchanged original
   250 entries and original pin manifest; original manifest SHA remains
   `bec21f6846336b5c33baf1f17a5b0dd0a5830fe245246401843cb847176b3e79`.
3. Read-only named infrastructure hashes/directory listing, actual diff and byte comparisons.

The six-check `static.guard-test.mjs` and its prior result were inspected, **not rerun**: its last
check calls `stage()`/`execute()` with missing releases. Even though these calls are intended to
reject before writes, this request explicitly disallowed stage calls. Its other checks are static
identity/regex checks, not evidence addressing F1/F2 or successful native/worker runtime.
The candidate directory has no workspace, source snapshot, stage, release-consumed or native-smoke
receipt. No preparation/pin generator was run and no pins were regenerated.

### Verified candidate SHA-256 identities

| File | SHA-256 |
| --- | --- |
| driver.mjs | e1c80ca752c586b07fd1e05bcd6d0456ac82f47cef12b627d908caa0e8118c26 |
| vitest-fork-policy.cjs | 33489c0002177626a9961b6c932b46d3ecb59059d46c34c8b4bf650848d6cb7c |
| isolated-e2e-runtime-guard.cjs | 808bcc0868245267cf7bf0f64394eeaece8fee2925a961329d033439a76a5a30 |
| runtime.mjs | bd6371fd64e79ee38a81cef16e0afbb1838449f026547ee768d94529372024fd |
| pins.mjs | 075aed012b3d674ca50244c25d83f9610027aab3cf86901c8f9d639b7a0be37c |
| pins.json | 4ecdca068264c9277af03b3273637611fc3fe846215c1b9e4bf7ff8d06e89c10 |
| policy.guard-test.mjs | 62520b4567c72e81f52757f5929cba766146ad3181f0702cc07f1512f4e6a605 |
| static.guard-test.mjs | b22f7f3f12c0346d3f2beece3835e4fb7195a96578b0803ad9a2d5c7b56c5c49 |
| prepare.mjs | d7df16f3e7761d90e383303824ef3fd56723de8bad2edcdb28e41c4e941b1d8e |
| make-pins.mjs | 6e6cac180b2dcf1a4e044d83bdef0159759ee8006b4df224194bebf45205fe67 |

Installed launcher SHA is
`a2d629ec07fbaf58055bca9858076c6c13763042d97196272c45ccfdb727f498`;
worker SHA is `b461149b7a4488ff72f90af16d900ad9c8c410e1b8ddb2c443d49f6cd1aa7206`;
warning preload SHA is `a5012da3d2027007781baecda154d343d8c7ad2327b79bec65b1b60a41f42dd1`.
Pinned Node remains v24.22.0 at the policy's exact path, SHA
`b468fb9c67427c9d3aec07ee1105e63020923a631a9a2a00beb71a7ba3768bfd`.

## Native and overall release status — unchanged

Per the current parent-owned status supplied for this review, the already-spent original-6c native
attempt **actually failed in the same borrowed runtime/Core startup before PID registration** and
lost its original cause. This review neither reran nor reclassified it. The separate private 54d
diagnostic variant under construction has no retry authority from this work. Byte identity and fork
mocks do not prove the native helper works. Overall execution remains blocked until native evidence
and a coherent independently reviewed/released current source candidate exist, in addition to
resolution/review of the fork-policy findings. Historical preparation language describing smoke as
ready/not run is not current evidence overriding the known failure.

No source capture/stage, native smoke, BrowserServer/Chrome, actual fork, Vitest import/list/run,
SQL/admin/migration/drop, compile/sync/build, app/auth/provider, package-manager/download or commit
was performed. No policy or application code was edited. The only authored artifact is this canonical
dated working review. Root 9f remains the designated sole 5184 browser owner; this review did not
inspect/control its browser or start an app/source writer. **No full-run or retry approval is granted.**
