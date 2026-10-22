# Independent isolated server-suite safety review

## Decision: BLOCKED — one reproduced durability defect

Reviewed candidate `.dev/server-unit-72ce3ec6-37aa-4701-bcc2-8462fe329350/` under
`/Users/beowulf/code/demdis/juno`. **These exact candidate bytes are NOT approved.**
Do not proceed to fresh source capture or the separately authorized SQL/server run on the strength
of this review. No release, source snapshot, execution permission, native authority or retry is
created here. The finding is a small implementation defect, not a request to redesign isolation.

Read `AGENTS.md`, `docs/development.md`, and the complete canonical
`isolated-server-suite-staging.md`, `full-unit-fork-snapshot-review.md` and
`e2e-create-intent-review.md`. Inspected actual driver, ownership, runtime, fork policy, launcher,
workspace/lifecycle helpers, pin verifier/generator, both mock suites, root Vite configuration and
installed Vitest filtering order. Did not accept the preparation summary as execution proof.

## B1 — unchecked short journal writes allow CREATE without durable CREATE intent

**Location:** candidate `runtime.mjs`, `journal()`, the single `writeSync(fd, line)` immediately
before `fsyncSync(fd)`. `ownership.mjs:create()` treats a normal return from this function as
successful durable intent/ownership evidence and clears pending after the latter append.

`writeSync` returns a byte count; a nonthrowing short write is not a complete-record guarantee.
The candidate ignores that count. `fsyncSync` only synchronizes the bytes actually written.
Consequently a truncated intent/ownership/drop/absence record is treated as successfully saved.
This violates the required durable complete CREATE intent **before** CREATE and fail-closed
partial-save contract. It is not an assertion that such a disk failure occurred on this machine.

**Independent executable reproduction, no SQL or filesystem journal:** extracted the actual
`journal.toString()` into a function with injected `openSync/writeSync/fsyncSync/closeSync`, then
passed that actual journal implementation to the actual `DatabaseOwnership` class. Operations were
in-memory catalog mocks. For each `writeSync` return value **0 and 1**, the journal returned normally:

| Injected write result | Actual class behavior | Persisted-byte simulation |
| --- | --- | --- |
| 0 bytes per call | 2 CREATEs; pending cleared; 2 DROPs; absence accepted; `canRemoveWorkspace() === true` | 0 bytes across 9 journal appends |
| 1 byte per call | Same | 9 bytes across 9 appends; no complete JSON record |

Thus this is not merely missing test coverage: the real new implementations permit the forbidden
sequence under the injected partial-save fault. The submitted fsync-order mock never checked the
write return value, so its PASS does not exclude this defect. Upstream E2E evidence uses
`writeFileSync`, not this new unchecked single-write implementation.

**Required bounded remediation:** ensure the entire encoded record is written before fsync and
successful return (e.g. a complete-write API, or a checked byte-offset loop that rejects no progress).
Any unsuccessful completion must throw; existing pending/uncertainty must remain set, no CREATE may
be sent on failed intent persistence, and no later cleanup/removal may proceed on unresolved
ownership/drop evidence. Add focused regressions for zero progress, short positive writes and
failure after partial progress, including intent and ownership writes and an already-known first DB.
Retain accepted policy/helpers/predecessor assertions; use a new independently reviewed candidate
and pin identity for remediation. **No fix was made by this reviewer.**

## Independently verified evidence and unaffected boundaries

- Direct pinned Node 24.22.0, empty inherited environment except `PATH=/usr/bin:/bin`:
  **71/71 inherited fork mocks PASS** and **73/73 server pure/mock checks PASS**. No node:test
  subprocess runner, real fork or Vitest import was used. Their successful results do not close B1.
- Read-only `verifyPins()`: **304/304 match, 304 unique**, manifest SHA-256
  `1ac3a93f7e859a4b68a89f60387ad8831938bd95a6221146088d0d3975546af6`.
  Independently matched **286/287 upstream pin pairs**; the sole omitted executable pin is the native
  binary, whose exact prior entry remains provenance-only. No native binary was probed here.
- Accepted policy equals actual 0d policy byte-for-byte. Operational policy reverses exactly to it
  by candidate UUID substitution alone. The entire 71-case inherited mock file likewise reverses
  exactly by UUID substitution. Launcher, lifecycle and workspace helper bytes equal upstream.
  Frozen fork snapshot, exact env/IPC/stdio/flags/entrypoint/Node, no-shell/no-detach, same-group and
  ESM synchronization constraints are not widened.
- Both actual Vitest call sites use the common scheduling vector with explicit `--project server`.
  Actual cache transform inverse restores the complete original Vite file and its test definitions.
  No pool/assertion/default-timeout/retry edit or provider/browser fallback exists.
  Installed `cli-api.BK8pd4xc.js` filters rejected projects at lines 11159–11164 before
  `resolveBrowserProjects` at 11187; server filtering is mock-executed against its real config hook.
  The installed provider descriptor factory does not import the SDK until `openBrowser`.
  Chrome/system-browser mock attempts are rejected before original spawn (zero original calls).
- Driver/runtime do not import the BrowserServer/native transport or depend on the native driver.
  Native status stays NOT_STARTED, client PENDING and full suite NOT_RUN. Inventory selection is
  recomputed, not fixed to 179; collection/result reconciliation targets server paths only and
  requires all 21 PG paths plus zero failed/pending/todo/nonpassed assertions. The stated current
  **143 server / 36 client** is preparation filename evidence, **not a fresh snapshot or collection
  performed by this reviewer**. Parent must inspect the actual future inventory and PG flags.
- Inspected future source capture: Git tracked plus nonignored untracked inputs, modified bytes,
  secret/media/generated exclusions, per-component source-symlink rejection, before/after/private
  comparisons and execution-input digest. Dependency helper allows only declared package links in
  private real containers with canonical installed targets; no hidden metadata/.pnpm/.bin/root-wide
  module link is copied. Driver requires 76 declared links. No source capture/link operation ran here.
- Installed direct CLIs, private HOME/XDG/TMP/cache and private Wrangler configuration remain used;
  both Hyperdrive URLs and explicit DB environment URLs use this UUID's targets. Maintenance URL
  must explicitly be loopback PostgreSQL `/postgres`, with no root `.dev.vars` fallback. Changing
  pathname **reuses maintenance-role credentials/authority**, not a role sandbox; no privilege DDL,
  grant, new role, FORCE DROP or backend termination is introduced.
- Additional independent fault cases passed: thrown write failure and thrown fsync failure send no
  CREATE; pending in-flight CREATE vetoes all probes; late settlement with incomplete roles cannot
  clean up; DROP side effect followed by lost acknowledgement prevents subsequent probes/DROPs/
  removal; interrupted starting slot remains unproved even after late PID registration and mock
  group/API close. These complement, rather than replace, the submitted ack-loss, identity/marker,
  exact-absence and API-close/dead-group cases. No real process/SQL race was simulated.
- With successful complete journal operations assumed, inspected order remains runtime closure
  first, nonempty complete ownership, all-target OID/owner/comment/current-DB/zero-session proof,
  per-DROP recheck, plain exact-name DROP, exact-name absence, then URL-bearing config deletion.
  B1 prevents unconditional approval of that assumption. No vacuous empty-owned-set success is used.

Independent added harness: `/tmp/juno-server-safety-72ce3ec6-independent.mjs`, SHA-256
`7b5902c2052cdfa65be5ed92bda08506a8f320bf693c1d55e81ebefe9d4793b7`.
It was run directly with the pinned Node and `--experimental-transform-types`; all resource APIs in
its fault cases are injected mocks. It does not stage, call driver functions, import an application,
open SQL, or launch children. This temporary reviewer fixture is not an execution dependency.
The author's 13-file syntax result was read, **not independently rerun**.

## Exact reviewed candidate identities

All SHA-256 values below were independently recomputed. The verified 304-entry manifest identifies
the remaining pinned installed/predecessor inputs; predecessor files/manifests were not rewritten.

| File | SHA-256 |
| --- | --- |
| driver.mjs | `f6eafa94a4ca1d73786285ab71f4f96f8061c895e3d9f558e8c1c8737e9888cb` |
| server-policy.mjs | `1bc1a533bb1ef4e658c528dc424561b2370d9621a1903134cd694a52b7bf236b` |
| ownership.mjs | `db5d1e04cb1b684c141cae0152f5c14ee3f8fea7e11eff92938e153d91563e29` |
| runtime.mjs | `3ca5963732f98109dd99d7b604e04f94093b298526c2ca4570ffc7c36c3e1285` |
| pins.mjs | `266c8d11fba5648813aee5a07c021e7f5f87ebae2370e52932986cf318d14cf5` |
| pins.json | `1ac3a93f7e859a4b68a89f60387ad8831938bd95a6221146088d0d3975546af6` |
| make-pins.mjs | `aefaca54816020f37cc2f2b5097ff0fdf800c6cf6f2d0e14271069a49cf68dc9` |
| accepted-vitest-fork-policy.cjs | `be3bf93a14a0dffa28a53d2e4a42f2ceda13568e7c5935d99a6e6743f9836e66` |
| vitest-fork-policy.cjs | `8082528155c8670714efd5f95bcd27fee90a77acba83f0a59d7fdc3209c34129` |
| isolated-e2e-runtime-guard.cjs | `808bcc0868245267cf7bf0f64394eeaece8fee2925a961329d033439a76a5a30` |
| isolated-e2e-lifecycle.ts | `ec3a57a7b9dcb72e7b7e98db4a1ba82120b249c02308a36fbb45f7137ecea438` |
| isolated-e2e-workspace.ts | `c719ee312753d5550be7b586cbf4c1fc7ded587ea79060f46d770b14e1a919c7` |
| policy.guard-test.mjs | `33aec6012d367215afb9e464ff52058730e230440c56fcdb509b9bb1f57f32c0` |
| server.guard-test.mjs | `10738a6221886e5f8f4210d74de9102f41db759e31c18d045caaadf715977165` |

Canonical input review hashes:

- `isolated-server-suite-staging.md`: `40b5751744cc66e2f2ec01a8fef56cbc9a168381f2a06b222257360f42429ab1`
- `full-unit-fork-snapshot-review.md`: `d4b3c0389079e61e6cec7868f959844c76e2e0e36a70eed45ad190e6b2a06d17`
- `e2e-create-intent-review.md`: `5d492a83793ed1a1daf4095bc41096cc3089c61aaf8b806472e3e271f6eb40cd`

## Limits and next gate

Verified no candidate workspace/stage/snapshot/release-consumption/lifecycle/run artifacts exist.
Candidate files remained mode 0600. No application/test/source file, candidate or predecessor was
edited. Only this canonical report and the separate temporary pure/mock reviewer harness were written.
No source capture, actual fork/spawn, browser/SDK/native helper, SQL/admin connection, migration,
fixture, build/sync, package manager/download, provider/app contact, commit or release creation occurred.

Parent-supplied no-writer status, root full type-check 0 errors/4 baseline warnings, root 1c DONE with
its explicit archiveOwnCard exception, and 184's second native pre-gate failure/no native PID are
context only, not independent successes or permissions. Root browser owners were not contacted;
no native/full-suite authority is inferred. Parent's actual caller review, fresh source release and
snapshot/inventory review, then a distinct one-server-only SQL/run release remain separate future
steps **after B1 remediation and independent candidate approval**. Server-only evidence cannot
complete client/native/E2E coverage.
