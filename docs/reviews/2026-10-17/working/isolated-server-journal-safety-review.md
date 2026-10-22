# Independent incremental journal safety re-review

## Decision: BLOCKED for staging — journal B1/B2 resolved; concrete media-filter gap remains

Reviewed actual `.dev/server-unit-49d18a89-4945-4d97-87e3-ad9a4d5ab49f/` bytes under
`/Users/beowulf/code/demdis/juno`. This is a bounded static/mock review, **not execution permission**.
Read canonical `isolated-server-suite-safety-review.md`, `isolated-server-journal-remediation.md`
and `docs/development.md`; compared actual candidate/predecessor implementations, not just reports.
The parent's later media-filter concern is confirmed below. **Do not stage these exact bytes.**
No journal redesign is requested: the fixed single full-buffer-write decision is satisfied.

## B3 — source capture admits review evidence JPEGs contrary to the media-exclusion contract

**Location:** `driver.mjs:20–22` (`allowed`), default `sourceState` at line 33, and `stage` copy loop.
The actual predicate rejects `webm`, `har`, a `videos` path component and certain other extensions,
but does not reject review evidence JPEGs. There is no subsequent media exclusion: `sourceState`
filters Git-tracked/nonignored-untracked paths through this predicate, hashes regular file bytes,
and the staging loop copies every resulting entry. Symlink checks and digest comparisons do not
remove media. `selectFiles` is applied afterward for test inventory, not as a source-copy filter.

Independent read-only reproduction extracted the actual predicate from `driver.mjs` and applied it
to the existing evidence-directory filenames, without reading image contents or capturing source:
**49/49 JPEGs accepted**, totaling **6,237,228 bytes** by stat. Concrete accepted example:
`docs/reviews/2026-10-17/evidence/r1-02m10s.jpg`. The ordinary file finder also lists all 49 without
an ignore override. Parent independently reports these are nonignored. Thus this is not hypothetical
extension coverage: these review artifacts are eligible for the future snapshot today.
This gap is inherited, not introduced by the journal patch; the earlier review's blanket assertion
that media were excluded was too broad.

**Required bounded correction:** exclude review evidence/media/large review artifact paths from
capture, with focused predicate regressions. Scope the exclusion to evidence/review artifacts or
other explicitly non-product media locations; **do not blanket-ban product static assets/images**
that application compilation or Vitest may require. Preserve all relevant source/configuration,
untracked tests, dynamic server inventory and all 21 PG paths. Publish immutable replacement
candidate bytes/pins and obtain bounded re-review before asking for snapshot authorization.
No code fix was made here.

Separately, full before/after capture equality includes retained review Markdown even though
`inputDigest` excludes `docs/reviews/`. Review-document writers must be quiescent for a coherent
stage. Parent's plan to wait for document owners' release addresses that concurrency prerequisite;
it does not correct the media predicate or authorize staging now.

## B1 — complete journal durability gate: resolved within pure/mock scope

Actual `journal()` encodes the complete JSON record **plus newline** into one UTF-8 `Buffer`, calls
`writeSync(fd, buffer, 0, buffer.byteLength, null)` exactly once, and requires a safe integer exactly
equal to that byte length **before fsync**. Zero/short/invalid returns throw, without retry or fsync;
`finally` attempts close. Thrown open/write/fsync/close faults cannot report success. Simultaneous
write/close failure still rejects (close can replace the thrown error; it cannot forgive it).

Independent reviewer fixture used the actual exported function's source with injected filesystem
operations and the actual `DatabaseOwnership` class. For **0, 1, len−1, −1, NaN, undefined,
Infinity, fractional, string, null, oversized**, and thrown **open/write/fsync/close** faults, it
exercised intent and ownership records both on the first DB and on a second DB after a known first:

- Pending exists before the intent append; failed intent sends **zero CREATE**.
- Successful CREATE is ordered **full write → fsync → close → CREATE**. Separate multibyte Unicode
  record check establishes UTF-8 byte length and final newline, not JavaScript string length.
- Ownership-record failure leaves the new DB unowned/pending and globally uncertain; a previously
  proven first DB remains retained as well. No failed record clears pending.
- After uncertainty, cleanup and removal authorization reject with **no additional operation calls**:
  no cleanup catalog inspect/target/session/remaining probe, DROP or absence/removal success.
- Separate single-call probes establish one write, zero fsync, one close for every invalid count.

`ownership.mjs` is byte-identical to the blocked predecessor. Existing durable-intent and
pending-before-journal boundaries are preserved rather than reimplemented.

## B2 — initial cleanup logging failure cannot suppress shutdown: resolved within pure/mock scope

Actual `beforeDestructiveCleanup` separately attempts initial record, `await closeAll()` and
`assertStopped()`, preserving every failure in `AggregateError`. Only the all-success branch
records `runtime-proven`. The independent eight-way journal/close/assert matrix verifies call order,
error retention and no proof on any failure. The actual unchanged `OwnedRuntimeGroups` was also
used with injected API/group operations and each journal fault: API close and group stop are still
attempted when logging fails. API or group failure never becomes runtime proof. Even when both
really close, logging failure rejects the prerequisite and retains both mock DBs/workspace.

The actual driver's awaited gate remains before `ownership.cleanup`; its catch marks FAIL and
leaves `cleanupProven` false. The only URL-bearing config removals require that flag. Initial or
final proof logging failure cannot fall through to SQL cleanup or configuration removal. Final
proof-record failure is additionally exercised by the submitted regression suite. These are mock
resource proofs, not observations of real process groups or PG.

## Reproduced checks and preserved boundaries

All executable checks used existing direct Node **v24.22.0** at
`/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node`, with
`--experimental-transform-types` and `env -i PATH=/usr/bin:/bin`. No subprocess test runner was used.

| Independent rerun | Outcome |
| --- | --- |
| Inherited fork fixture | 71 PASS; zero real forks/Vitest imports/browser launches |
| Inherited server fixture | 73 PASS; pure/mock/static only |
| New journal fixture | 106 PASS; actual journal/ownership/lifecycle with injected resources |
| Reviewer-owned fixture | 113 fault/shutdown scenarios PASS, plus UTF-8/no-retry/privacy/lineage probes |
| Direct syntax checks | All 15 `.mjs`/`.cjs`/`.ts` infrastructure files exit 0 |
| Current pins | 321/321 rehashed, 321 unique; manifest still UNAPPROVED |
| Lineage fixture | Old 304 pins verified; 286 upstream executable entries rehashed; 34 predecessor files unchanged |

The reviewer fixture initially had two incorrect *fixture* ordering/count expectations (it omitted
close in the successful ordering and omitted the already-successful intent fsync in an ownership
fault scenario). Those expectations were corrected; no candidate bytes were edited. Final fixture:
`/tmp/juno-journal-review-49d18a89/review.mjs`, private 0700 parent / 0600 file, SHA-256
`3c8f6a35a9c86914572f75765048df4257142e72cf021be26925ddfcc260e120`.
It uses only mocked resource APIs and static reads; it is not a runtime dependency.

Independent whole-file inverse comparisons verify:

- The complete 71-case fixture differs only by operational UUID. The complete 73-case fixture
  differs only by UUID and the declared normal write shim `return line.byteLength`. No assertion
  body was removed, weakened or replaced. That byte-count shim plausibly models Node's contract.
- Driver, server policy and pin verifier reverse exactly to predecessor by UUID replacement.
  Ownership, lifecycle, workspace and launcher helpers remain exact. Accepted fork policy equals
  the 0d reference; operational fork policy differs by UUID only. Pin generator's extra delta is
  predecessor/new-regression lineage pinning; it was read, **not executed**.
- Old 304 manifest remains `1ac3a93f7e859a4b68a89f60387ad8831938bd95a6221146088d0d3975546af6`.
  0d manifest remains `454b7e789774920c65246d53d248978f7814532ade503d77536aae429b8cc626`.
  Its single Chrome entry is exact historical **provenance only**, not a required executable.
  No Chrome/native binary was read/probed. The pinned server Node dependency remains verified.
- Both list/run call sites use the unchanged common `--project server` scheduling vector.
  Cache-only transform, defaults/includes/assertions/timeouts, no-browser/import boundaries,
  installed project filtering, dynamic inventory, all-21-PG reconciliation and zero-skip checks
  remain at the accepted prior static boundary. No entire-infrastructure redesign review is claimed.
- Structured evidence field/value allowlists are unchanged; unknown error/argv/env/DSN/URL/capability
  fields and URL-shaped names/roles are rejected. Aggregate errors are not serialized by the driver;
  driver failure output stays fixed text. Candidate directory/files are 0700/0600, and actual
  diagnostic/config/log writes request 0600. Raw private child logs are not claimed sanitized or
  suitable for publication.
- No workspace/stage/snapshot/release-consumption/lifecycle/run artifact exists. No execution or
  source-capture method was called. Candidate/predecessor files remain unchanged.

## Exact identities independently rehashed

| File | SHA-256 |
| --- | --- |
| pins.json | `5d2f4583230a6dac8dccb575476736116120ca574d05c1876f84ffdd4fe52acc` |
| runtime.mjs | `58d7ed59dac88d792bfe1d99b67cf7abadcd58b2137fcfd9419ede1d6b217c0b` |
| ownership.mjs | `db5d1e04cb1b684c141cae0152f5c14ee3f8fea7e11eff92938e153d91563e29` |
| driver.mjs | `5c083ac9d4460a01be2a5a38bb5013f34841eabb27c197aa865f44d2f7dea35e` |
| server-policy.mjs | `c1fac63f18285d85b262f4e4d9ebdb5b010233b386d4e1ed65dbfcf320bc2ba2` |
| journal.guard-test.mjs | `de76677849f2f524ec3a091bb3926ac76d721d2371a36666728da432060a1b14` |
| lineage.guard-test.mjs | `7867a4dddd93464bfa87a4b8722f1633e367990f0ed5352bd33b09a9462ef186` |

## Recommendation and remaining gates

**Resolve B3 and re-review replacement pins before staging.** Journal B1/B2 need no further redesign
on this evidence. If the scoped capture correction is nonblocking on re-review, recommend proceeding
to a *separately authorized* fresh source stage, not directly to a server run.

Future gates remain distinct: (1) final source/document-writer release and fresh snapshot permission,
with `authorizeSourceSnapshot=true`, `authorizeOneServerSuite=false`; (2) inspect actual captured
bytes, dynamic inventory/untracked sources/all 21 PG paths and dependency drift; (3) distinct fresh
nonce and exact snapshot/pin hashes authorizing **ONE server-only run**, with
`authorizeSourceSnapshot=false`, `authorizeOneServerSuite=true`. **Both future releases must keep
`authorizeOneFullSuite=false` and `nativeBrowserAllowed=false`.** This report grants none of them.

Parent reports `JUNO_UNIT_LOCAL_ADMIN_URL` absent. Future SQL needs explicitly approved private
maintenance input, not guessed credentials or a secret-file fallback. No credentials, `.dev.vars`,
auth state or other secrets were read here. No actual fork/spawn/SQL, stage/source capture, Vitest,
application/provider/browser/native execution, package manager, build/sync, commit or release occurred.

Parent's no-root-app/test-writer status, Root 7 closed/Themis EN/C archived exception, and another
active private Native 0c review are contextual, not independently rerun evidence or authority.
Historical full-suite 1041 results are not current results; the preparation's 143 server filenames
are not tests run. Client/native/full-suite proof remains pending regardless of these mock passes.
