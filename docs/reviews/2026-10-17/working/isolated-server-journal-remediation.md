# Bounded server journal remediation — UNAPPROVED

Root: `/Users/beowulf/code/demdis/juno`. Canonical working report; no execution authority.

New private candidate: `.dev/server-unit-49d18a89-4945-4d97-87e3-ad9a4d5ab49f/`.
The directory is ignored and mode **0700**; every candidate file is **0600**.
Blocked `72ce3ec6` and predecessors remain immutable. This report is the only new nonignored
artifact from this task. No application/test/configuration source was changed.

Read canonical `isolated-server-suite-staging.md`, `isolated-server-suite-safety-review.md`,
`docs/development.md`, and actual predecessor runtime, ownership, driver, pin and fixture code.
The independent B1 reproduction is accepted as a defect, not dismissed by earlier mock successes.

## Exact bounded changes

### Complete-byte journal gate

`runtime.mjs:journal()` encodes the **entire JSON record plus newline** as one UTF-8 `Buffer`.
It invokes `writeSync(fd, buffer, 0, buffer.byteLength, null)` exactly once. The returned value must
be a safe integer exactly equal to `buffer.byteLength` before `fsyncSync` is called. Any incomplete
or invalid return throws immediately: **no retry/loop, no fsync, no success**. UTF-8 byte count,
not JavaScript string length, is authoritative. Descriptor closure remains in `finally`.
Open/write/fsync/close errors all fail the operation; even simultaneous write/close failure cannot
return success (the finally-close error propagates).

`ownership.mjs` is **byte-identical** to the blocked predecessor. Its existing pending-before-intent
and uncertainty catch therefore receive the newly thrown journal failure. Failed intent sends no
CREATE; failed ownership evidence cannot clear pending. Cleanup remains globally vetoed for known
and unknown resources, including a previously proven first DB. No cleanup catalog probes, DROPs,
absence or removal authorization follow CREATE/identity uncertainty.

### Journal failure cannot skip owned shutdown

`beforeDestructiveCleanup()` independently attempts the initial journal record, `await closeAll()`,
and `assertStopped()`, retaining every thrown failure in a private `AggregateError`. It throws if
any prerequisite failed; only complete success reaches `runtime-proven`. An API/group/handle failure
never produces that proof. A failed initial record also remains FAIL even if shutdown succeeds.
A failed final proof record propagates normally. No errors or credentials are newly published.

The actual driver is unchanged apart from operational UUID substitution. Its existing awaited
prerequisite prevents entry to ownership cleanup on any such rejection; its catch records FAIL and
retains DBs/workspace/configuration. There is no catch-and-continue cleanup authorization.
`OwnedRuntimeGroups` and the entire lifecycle helper remain byte-identical: **no timeout or API
policy change**. Unproved runtime shutdown or empty/incomplete DB ownership is not promoted to an all-resources proof.

### Explicit fixture allowance and identity changes

The full inherited 71-case fork fixture reverses exactly by UUID substitution. The full 73-case
server fixture also reverses exactly after removing one explicitly allowed fixture-support change:
its normal `writeSync` shim now **returns `line.byteLength`**, rather than `undefined`. Every prior
assertion body is retained; there is no weakened/deleted assertion. Normal mock writes now model
Node's real byte-count return contract.

Accepted fork policy reference bytes are exact. Operational policy differs from accepted 0d bytes
only by this candidate's UUID. Driver, server policy and pin verifier have UUID-only deltas. Pin
generation additionally verifies and includes the blocked predecessor's manifest/infrastructure,
new regressions and lineage evidence. Launcher/workspace/lifecycle helpers are unchanged. Explicit
`--project server`, cache-only transform, defaults, all 21 PG paths, dynamic source inventory and
separate release gates are unchanged.

## Actual verification — pure/mock/static only

All Node invocations used installed
`/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node`, **v24.22.0**, with
`--experimental-transform-types` and an empty inherited environment except `PATH=/usr/bin:/bin`.
No `node --test` subprocess runner was used.

| Check | Result |
| --- | --- |
| `policy.guard-test.mjs` | **71 PASS**, zero real forks/Vitest imports/browser launches |
| `server.guard-test.mjs` | **73 PASS**, original bodies retained |
| `journal.guard-test.mjs` | **106 PASS**, actual journal/ownership/runtime with injected resources |
| Direct `--check` | **15 infrastructure files**, exit 0, empty syntax output |
| New `verifyPins()` | **321/321 match; 321 unique; UNAPPROVED** |
| `lineage.guard-test.mjs` | Old **304/304** verified; 34 predecessor files unchanged; exact fixture/helper/policy lineage |

Regressions cover 0, 1, length−1, negative, NaN, undefined, oversized and fractional write returns,
plus thrown open/write/fsync/close faults. Each is exercised at actual intent and ownership journaling,
including second-DB failure after a known first DB. They assert pending/uncertainty, zero cleanup
probes/DROPs/removal authorization and retained catalog resources. A 1-byte simulated append can
leave `{`, but never authorizes CREATE on failed intent. Successful ordering is
**writeFULL → fsync → CREATE**. UTF-8 complete payload/newline is separately verified.

Shutdown checks include the complete journal/close/assert failure matrix, actual unchanged lifecycle
API/group/handle/startup failures, final proof-write failure, and all journal faults at cleanup entry
with two known DBs and successful/failed actual mock API/group shutdown. Close is attempted despite
journal failure; failure remains FAIL, with no runtime proof or SQL/removal authorization.

Old manifest SHA-256 remains
`1ac3a93f7e859a4b68a89f60387ad8831938bd95a6221146088d0d3975546af6`.
0d **287-pin** manifest remains
`454b7e789774920c65246d53d248978f7814532ade503d77536aae429b8cc626`:
**286** executable entries rehashed; Chrome's one historical entry is exact **provenance only**.
No Chrome/native binary probe occurred; the server continues to verify its pinned Node binary.

## New SHA-256 identities

| File | SHA-256 |
| --- | --- |
| pins.json (321) | `5d2f4583230a6dac8dccb575476736116120ca574d05c1876f84ffdd4fe52acc` |
| runtime.mjs | `58d7ed59dac88d792bfe1d99b67cf7abadcd58b2137fcfd9419ede1d6b217c0b` |
| ownership.mjs (unchanged) | `db5d1e04cb1b684c141cae0152f5c14ee3f8fea7e11eff92938e153d91563e29` |
| driver.mjs | `5c083ac9d4460a01be2a5a38bb5013f34841eabb27c197aa865f44d2f7dea35e` |
| accepted-vitest-fork-policy.cjs | `be3bf93a14a0dffa28a53d2e4a42f2ceda13568e7c5935d99a6e6743f9836e66` |
| vitest-fork-policy.cjs | `e2f9146d2264cc993689957db0a3e8dec9cac3edb38a6fc3ae2e7fe42351c829` |
| journal.guard-test.mjs | `de76677849f2f524ec3a091bb3926ac76d721d2371a36666728da432060a1b14` |
| lineage.guard-test.mjs | `7867a4dddd93464bfa87a4b8722f1633e367990f0ed5352bd33b09a9462ef186` |
| journal-mock-results.txt | `d6e27f382714fa184a6f0a595ee6c0bc5bbeafb75fe79ffe3858556658f17812` |

Remaining hashes are in the verified manifest; private result files accompany the candidate.
No workspace, stage/snapshot, release-consumption, lifecycle or run artifact exists.

## Limits and next decision

**UNAPPROVED: parent independent re-review of these actual bytes/pins is required.** No fresh source
snapshot/stage, actual fork, SQL/DB probe/migration, Vitest/application/browser/provider execution,
build/sync, package manager, commit or release occurred. Pure in-memory catalog mocks are not PG
proof. No new execution permission, retry or infrastructure architecture is introduced.

Fresh source release, snapshot/inventory review and distinct one-server-run release remain separate
future parent decisions. Client/native/full-suite evidence remains pending. Parent's unrelated 89
native envGate fix is outside scope. Parent reports no root source writers, Root 7 closed/Themis EN
and C's archived exception; those are context only, not checks rerun or authority granted here.
