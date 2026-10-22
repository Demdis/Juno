# Independent incremental private fork-snapshot review

## Bounded decision

**Repaired fork-policy delta: ACCEPTED for the reviewed static/mock boundary only.**
**Actual fork/Vitest compatibility: NOT EXECUTED. Overall full run: BLOCKED / NOT AUTHORIZED.**

Candidate: `.dev/full-unit-vitest-fork-0d28c1fb-1f13-478e-8816-f31743241c75/` under
`/Users/beowulf/code/demdis/juno`. The prior 847 candidate remains historically UNAPPROVED;
this decision applies only to the new bytes identified below. No blocking finding remains in the
reviewed snapshot repair. This is neither blanket infrastructure approval nor a release file,
source freeze, native retry permission, DB authorization or full-run/E2E permission.

Read the canonical `full-unit-vitest-fork-review.md`, `full-unit-fork-snapshot-remediation.md`,
`full-unit-vitest-fork-policy.md` and development guide; inspected actual candidate policy, guard,
driver, tests, pin verifier/generator/preparation sources, predecessor assertion bodies, installed
launcher identity and pinned Node's embedded native-function source. Preparation/generation/driver
modules were not executed or imported. Only the read-only pins module and the inspected mock/static
tests were imported/executed.

## Findings and closure of previous findings

### F1 — Inherited environment disappearing on spread: CLOSED in this candidate

`descriptors()` rejects proxies before reflection, then accepts only ordinary/null object prototypes
for caller options/environment. It inspects every own key/descriptor, rejecting symbols,
nonenumerable properties and accessors. `snapshot()` requires own env/execArgv/stdio/serialization.
`environment()` copies string data into a new frozen null-prototype object. The child key set is
checked for exact own membership and values, including a loop rejecting unexpected own keys; it is
not just a key-count/inherited lookup comparison.

The actual previous PoC (inherited NODE_OPTIONS plus compensating own NODE_PATH) is in the rerun
suite and rejects with zero mock-child calls. A null-prototype environment missing its own preload
also rejects. Custom prototypes cannot supply required inherited values. The trusted native-parent
`process.env` prototype exception is identity-limited and not applied to supplied child environment.
No original child env is spread into the eventual native call.

### F2 — Getter/options/env TOCTOU: CLOSED in this candidate

`const launch = snapshot(modulePath,args,options,cwd)` precedes semantic validation. The local
modulePath/args/options variables are then rebound exclusively to that record. The sole launch is:

```js
return originalFork(launch.modulePath, launch.args, launch.options);
```

All semantic checks inspect that same material, including the already-stringified exact DEV/PROD
values. There is no subsequent original-input reread, spread, coercion, getter or caller iterator.
Arguments and execArgv are copied by own indexed string descriptors into fresh frozen dense arrays;
options, env and the enclosing launch record are frozen. stdio is only the primitive `pipe`, not a
nested array; serialization is only `advanced`. All other accepted option values are primitives;
unknown options (including signal) are rejected. Thus there is no forwarded mutable nested caller
array/object hidden behind an unvalidated option.

The mock suite rejects flipping getters for all eight allowed options and selected env fields with
**zero getter invocations**, plus proxies at options/env/args/execArgv with **zero traps**. Frozen
forwarded-content/identity tests and mutation of originals during the entrypoint hash read pass.
The source's exact final call establishes that the validated record is forwarded, not merely an
equal-looking second copy. No real fork is necessary to prove these wrapper/mock claims.

### Coverage qualification

The inherited original **34 assertion bodies are unchanged**, not the entire test harness:
the fixture additionally injects host Object/Array into the VM so same-realm prototype checks work,
and adds the mock filesystem onRead hook. The candidate adds 37 regression cases, totaling 71.
This is deliberate fixture support, not evidence of a real native/worker execution.

Independent additional in-memory mock matrices also covered both arrays separately (getter, proxy,
revoked proxy, sparse, extended, symbol iterator, null prototype, inherited index), options and env
separately (revoked proxy, custom prototype, symbols, nonenumerable, missing required, accessor),
and 14 incorrect DEV/PROD value/type cases. All **42 extra cases passed**, each rejecting before
mock-child calls; instrumented getters/traps/iterators remained uncalled. No candidate test file was
edited to run these cases.

### F3 — Credential-contract limitation: REMAINS, accurately disclosed

The driver derives CONTROL_DATABASE_URL and ORGANIZATION_DATABASE_URL from the explicitly supplied
maintenance URL by changing pathname only. These owned target URLs **reuse maintenance-role username,
password and role authority**. Absence of the JUNO_UNIT_LOCAL_ADMIN_URL key is NOT exclusion of its
credential material, SQL role isolation, least privilege or a credential sandbox. The new comment
states this honestly. Browser environment filtering remains a separate unchanged boundary and cannot
establish CLI credential isolation. No real credential was inspected/printed, no admin connection was
made, and **no PG roles, grants/revokes or privilege changes are authorized** by this review.

## Preserved constraints and delta

- Exact canonical installed Vitest `dist/workers/forks.js`, regular-file/realpath/SHA checks, explicit
  empty args, exact v24.22.0 Node path/version/hash, private canonical workspace cwd and exact warning
  preload remain enforced. Unknown paths/aliases, flags, conditions, loader/import/eval/preloads,
  options, replacement Node/cwd, shell or detachment reject rather than being silently overridden.
- Controlled defaults are materialized before validation in the sole frozen record. Accepted final
  values are `detached:false,shell:false`, pinned execPath and candidate workspace cwd. Initial and
  current parent env are descriptor snapshots; exact run identity, both owned URL paths and guard
  NODE_OPTIONS must be retained. Direct CLI execArgv must be exactly `['--require',guardPath]`;
  the worker vector cannot recursively qualify. Guard/policy startup hashes and entry/Node/preload
  files are rechecked on each accepted call.
- Guard bytes equal 847. Its inverse delta exactly restores the original guard, preserving spawn,
  exec and synchronous-deny policies. Actual guard loading with launcher originals mocked still
  updates the pre-existing ESM named fork binding through `syncBuiltinESMExports()`.
- The actual new driver equals 847 after only UUID replacement and the two-line credential comment.
  Therefore pools, includes, assertions, timeouts, collection/reconciliation and scheduling have no
  new changes. Scheduling remains `--maxWorkers 1 --no-file-parallelism`.
- The historical 20 PG registrations plus
  `src/lib/server/repositories/statement-moderation-history.spec.ts` remain 21 unique paths required
  in selected source and reconciled results. RUN_STATEMENT_MODERATION_HISTORY_TESTS is explicitly
  `1` and JUNO_UNIT_RUN_ID is the new UUID. No 20-file cap or frozen current 177-file claim is made.
  Canonical history-spec counts (18 opt-in SQL + 10 pure) remain source-inspection claims, not tests
  run here; that application spec was not imported.
- Runtime, lifecycle, transport and workspace helpers are byte-identical to original 6c. Direct CLI
  process-group ownership and the parent BrowserServer/API/group/native-HTTP/all-socket cleanup
  conjunction are unchanged. Same-group child behavior is the static consequence of native fork
  with `detached:false`; no actual process-group/API/event observation was performed here.

## Pinned Node 24.22.0 frozen-input compatibility — static only

Read actual embedded `child_process` functions using `process.binding('natives')`, without invoking
fork/spawn or a native browser helper. On this accepted path:

1. `fork()` clones options to a fresh null-prototype object before assigning execPath/stdio. It reads
   supplied execArgv and constructs a new argument array with spreads. The explicit snapshot vector
   is not `process.execArgv`, so the eval-removal branch cannot mutate it.
2. String stdio becomes a fresh IPC-containing array on the cloned options. `normalizeSpawnArguments`
   slices args and copies options again; changes to these copies do not mutate the frozen snapshot.
3. Environment iteration reads the frozen null-prototype string env. `copyProcessEnvToEnv` writes
   NODE_V8_COVERAGE only when the current parent value exists and the supplied env lacks that own key.
   Acceptance requires all current parent keys in child env, so this branch does not write on the
   validated path. This is Darwin, not the additional z/OS branches.
4. The permission-model propagation path is not enabled by the pinned direct-CLI arguments or exact
   NODE_OPTIONS, and no permission flags are accepted in the worker vector.

**The frozen snapshot is readable by the inspected native fork implementation on that path; no static
frozen-input mutation incompatibility was found.** This is not execution proof. Installed Vitest's
actual start call still has env, execArgv, stdio `pipe`, serialization `advanced`; the full resolved
Vite/plugin env/conditions have not been collected. Unexpected runtime options must fail closed,
not trigger silent widening, config/pool changes or retries.

## Evidence independently executed

All commands used direct pinned Node with `env -i PATH=/usr/bin:/bin`, no loaders/package manager:

| Check | Result | Scope |
| --- | --- | --- |
| Candidate policy.guard-test.mjs | 71 PASS / 0 FAIL | Real forks 0, Vitest imports 0, browser launches 0 |
| Extra in-memory rejection matrices | 42 PASS / 0 FAIL | Mock-only; reran baseline 71 in same harness |
| Candidate static.guard-test.mjs | 6 PASS / 0 FAIL | Pure/static only; no driver import or stage/execute calls |
| verifyPins() + unique/subset checks | 287/287 match, 287 unique | Retains every old 274 path/hash; adds old manifest + 12 candidate infrastructure files |
| Historical pinned files | Original 250/250, previous 274/274 match | Existing original and previous manifests unchanged |
| Exact driver and original assertion-body comparison | PASS | UUID/comment-only driver delta; original 34 assertion bodies retained |
| Candidate absent-artifact checks | PASS | No workspace, stage.json, snapshot.json, release-consumed.json or native-smoke-consumed.json |

The six static categories remain helper identity, immutable predecessor pins, PG/env/scheduling
controls, inverse guard delta, installed launcher/native inspection, and source-only release/absent
workspace checks. Category six is **not** the previous dynamic missing-release stage/execute probe;
its replacement is appropriately disclosed and was inspected before execution. Static source matches
alone are not dynamic release-gate coverage.

One reviewer comparison initially assumed the whole original test prefix was unchanged and failed
on the two fixture additions described above; a corrected assertion-body-only comparison passed.
That was an overbroad review assertion, not a candidate mock-test failure. Its earlier driver and
287-pin/subset assertions had already passed; final pin verification was repeated successfully.
No pins or sources were regenerated to resolve the comparison.

### Independently verified SHA-256 identities

| Candidate file | SHA-256 |
| --- | --- |
| driver.mjs | `9f91485853fcc062e7445de031864f0b0fd584721f79fa9c02c9e9b566c001c0` |
| vitest-fork-policy.cjs | `be3bf93a14a0dffa28a53d2e4a42f2ceda13568e7c5935d99a6e6743f9836e66` |
| isolated-e2e-runtime-guard.cjs | `808bcc0868245267cf7bf0f64394eeaece8fee2925a961329d033439a76a5a30` |
| runtime.mjs | `bd6371fd64e79ee38a81cef16e0afbb1838449f026547ee768d94529372024fd` |
| pins.mjs | `2585c007424a36ccf42464429ffb868337083104587050d102a2f1bfd521b8ba` |
| pins.json | `454b7e789774920c65246d53d248978f7814532ade503d77536aae429b8cc626` |
| policy.guard-test.mjs | `0985736b21254300d01e12f284e5a4489b39d694e3a1c566207cecc2da02e163` |
| static.guard-test.mjs | `a4f3209382847f46230852d7e6eab8aa559dedf55bd140b955328134899b01cf` |
| make-pins.mjs | `63220ed4ecc0478d47a4e7ce1cae025c6488ff8cf58d906d9fa5ab5286169f04` |
| prepare.mjs | `2d46c006942aaad172626e8c4d54f06daaf2897631ab55f1a8b828c05cc3e243` |

Original manifest: `bec21f6846336b5c33baf1f17a5b0dd0a5830fe245246401843cb847176b3e79`.
Previous manifest: `4ecdca068264c9277af03b3273637611fc3fe846215c1b9e4bf7ff8d06e89c10`.
Installed launcher: `a2d629ec07fbaf58055bca9858076c6c13763042d97196272c45ccfdb727f498`.
Worker: `b461149b7a4488ff72f90af16d900ad9c8c410e1b8ddb2c443d49f6cd1aa7206`.
Warning preload: `a5012da3d2027007781baecda154d343d8c7ad2327b79bec65b1b60a41f42dd1`.
Node `/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node`, v24.22.0:
`b468fb9c67427c9d3aec07ee1105e63020923a631a9a2a00beb71a7ba3768bfd`.

## Remaining release status and operation limits

The original native startup attempt remains **FAIL**, before PID registration with original cause
lost. This review neither retries it nor upgrades absence observations into API/event closure proof.
The separate private 54d diagnostic candidate remains under b2 review; it is not approved or exercised
here. Root 9f UI round 6 DONE/closed, Themis EN/restored and no-app-writer status is parent-supplied
context, not permission inferred by this review.

Overall full execution still requires separately sufficient **Native evidence + a current coherent,
independently reviewed Source candidate/inventory + fresh explicit authorization**, including no-writer
and all existing release gates. Hash/realpath checks are not atomic filesystem locks; concurrent writer
or dependency drift invalidates the bounded result. Actual fork/Vitest/IPC compatibility remains
unexecuted, and no successful native, full-suite or E2E result is claimed.

No stage/source capture, actual fork/spawn, Vitest import/list/run, native browser/Chrome, SQL/admin
connection, prep/pin generation, build/sync, provider, package manager/install or commit was performed.
No application, candidate or predecessor source was edited. The sole authored artifact is this dated
canonical working review. **Bounded fork snapshot repair accepted; no full-run or retry approval.**
