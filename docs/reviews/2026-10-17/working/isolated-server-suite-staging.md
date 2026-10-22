# Isolated server-suite driver preparation — UNAPPROVED

Updated **2026-10-18 UTC**. Canonical working note in the existing dated review dossier.
Root: `/Users/beowulf/code/demdis/juno`; inspected HEAD:
`15daacbb5e973af9bec81a4814aba90e7c93c474`.

## Bounded status

**Prepared infrastructure only; NOT staged, NOT independently approved, NOT released.**
No source snapshot/copy, real worker fork, Vitest import/config evaluation/list/run, SQL/admin
connection, CREATE/DROP/migration/fixture application, application test, sync/build, Wrangler,
Playwright SDK/browser/native helper, provider request, install/download/package manager or commit
was executed. Existing root application, tests, scripts, configuration and predecessor artifacts
were not edited. This note is the sole new nonignored project artifact.

Candidate:
`.dev/server-unit-72ce3ec6-37aa-4701-bcc2-8462fe329350/`.
It is git-ignored, with directory mode 0700 and files 0600. Named infrastructure was derived from
`.dev/full-unit-vitest-fork-0d28c1fb-1f13-478e-8816-f31743241c75/`; original 0d/847/274/6c
artifacts remain immutable. No candidate `workspace`, `stage.json`, `snapshot.json`,
`release-consumed.json`, `lifecycle.ndjson` or `run.json` exists.

The eventual result can establish **SERVER-SUBSET proof only**, not complete all-source/full-suite
green. Read-only filename inventory currently finds **179 selected files: 143 server, 36 client**.
This is neither a snapshot nor Vitest collection. All historical **20 PG paths plus the 21st
`src/lib/server/repositories/statement-moderation-history.spec.ts`** are present in that server
filename set. Stage recomputes the current inventory; it does not freeze the old 177 or today's 179.
Collection and actual results must independently reconcile the selected server inventory. The 36
client files remain **PENDING**; their count is also recomputed rather than encoded as a cap.

## Accepted upstream evidence and exact-policy preservation

Read `full-unit-fork-snapshot-review.md` in this same directory. Its SHA-256 is
`d4b3c0389079e61e6cec7868f959844c76e2e0e36a70eed45ad190e6b2a06d17`.
The 4cc independent review accepts the 0d repaired fork delta **only for static/mock boundaries**:
71 candidate mocks, 42 independent extras, six static categories and 287 pins. Original 34 assertion
bodies were retained, with VM fixture support changes explicitly disclosed. Its pinned Node native
fork inspection found no static frozen-input mutation incompatibility. Actual fork/Vitest execution
remains unexecuted; this evidence confers no SQL, native, source-capture or run authority.

`accepted-vitest-fork-policy.cjs` is a **byte-for-byte clone** of the accepted policy, with its
accepted SHA-256 unchanged. The operational `vitest-fork-policy.cjs` differs **only in the single
run UUID literal**, because a new driver cannot use the old run's DB names/identity. The new mock
suite verifies the exact inverse substitution against the accepted reference and upstream bytes.
That operational identity delta still requires this candidate's independent review; no broader
policy widening or new worker options were introduced. The runtime launcher guard, lifecycle and
workspace helper are byte-identical to their upstream copies. The 71 inherited fork mocks also
retain their bodies and fixture support, substituting only the candidate UUID.

## Server-only boundary

- Driver/runtime contain no Playwright SDK import, BrowserServer transport import, `startBrowser`,
  `launchServer`, browser endpoint or native executable dependency. Native/browser evidence is
  explicitly **NOT_STARTED**, never passed. Client/full-suite evidence is PENDING/NOT_RUN.
- Both collection and execution include **`--project server`**. Scheduling otherwise remains
  `--mode test --configLoader runner --maxWorkers 1 --no-file-parallelism`.
- Root Vite project definitions, includes/excludes, pool/defaults, assertions, retries and timeouts
  remain untouched. The only private Vite transform adds `.unit-vite-cache`; inverse removal
  reproduces the exact source, including the entire test configuration. No provider connection or
  browser fallback transform exists.
- Static/mock inspection of installed Vitest 4.1.10 `WorkspaceVitestPlugin` executes its actual
  project-name-filter snippet with mock project state: client/client-chromium is rejected with
  `VitestFilteredOutProjectError`, server accepted. Installed project resolution discards filtered
  project errors before browser-project resolution. Browser server initialization is conditional on
  `isBrowserEnabled()`. The unchanged Vite config still imports the provider **descriptor factory**;
  that factory does not import the Playwright SDK or launch anything. Its SDK import occurs only
  inside `openBrowser`. These are static/mock proofs, not actual collection/runtime proof.
- The unchanged CLI preload denies unexpected Chrome/Chromium/native launcher, shell, detachment,
  exec and synchronous launcher APIs **before the original spawn**. Mocked Chrome/system-browser/
  package-manager launch attempts all reject with zero spawn calls. The only fork exception remains
  the exact accepted installed worker shape, same PG and pinned Node, with the new run identity.
  Unexpected behavior must fail closed; there is no authorized fallback or silent policy widening.
- The inherited lifecycle still requires every CLI process group **and** its API-close promise,
  plus every registered parent-owned handle, to prove closure. Dead PG alone does not forgive failed
  API close. There is no browser slot or native handle in this mode.

## Isolation and credentials

Future staging links only the **76 declared packages** into real private `node_modules` and scope
containers. No whole-module-directory link, `.pnpm`/hidden metadata copy, `.bin`, unknown entry or
package-manager operation is allowed. Source and root dependency metadata are checked for drift.
CLI paths are resolved from installed package manifests, realpath/hash pinned, and invoked directly
with the pinned Node; no package-manager shim is used.

The child environment is explicit, not a spread of the parent. HOME, XDG cache/config/data/state,
TMPDIR, cache and local Wrangler storage/config are under the candidate/workspace. Both explicit
owned DB environment URLs **and both private Hyperdrive loopback overrides** point to this UUID's
control/organization DBs. Private Wrangler config strips unrelated bindings/environments and marks
R2 local-only. The installed provider's known module-initialization environment marker is explicitly
seeded to its existing value, avoiding an unapproved added worker environment key; no provider or
SDK was imported to do that.

`RUN_STATEMENT_MODERATION_HISTORY_TESTS=1` and `JUNO_UNIT_RUN_ID` are explicit. Parent supplies only
`JUNO_UNIT_LOCAL_ADMIN_URL` as an explicit `127.0.0.1:<port>/postgres` maintenance target; root
`.dev.vars`/saved auth/provider secrets are never read. Future admin connection must also report
`current_database() = postgres`.

**Not a credential sandbox:** child-owned URLs change only DB pathname and therefore reuse the
maintenance URL's username/password and role authority. Omitting the maintenance environment key
is not excluding its credential material or establishing least privilege/role isolation. No roles,
grants/revokes or other privilege DDL are introduced or authorized.

## CREATE-intent/cleanup correction

The inherited full driver registered owned DBs only after awaited CREATE, which could falsely
report no DBs remaining after acknowledgement loss. The new `ownership.mjs` adopts the bounded
E2E create-intent semantics (the independently approved 54-guard work is upstream evidence, not
rerun here):

1. Set in-memory pending identity **before** the synchronous durable journal write and before
   awaiting CREATE. Journal records id/name/role/phase with `fsync` outside the workspace.
2. Capture original OID/owner OID/name/owner, mark the run comment, revalidate, prove current target
   DB/user, and fsync ownership evidence before clearing pending or claiming full ownership.
3. Failed CREATE acknowledgement, original identity capture, marker, target proof or intent/
   ownership journaling leaves pending/uncertainty. It globally vetoes **all cleanup catalog
   probes, DROP, absence claims and workspace/config removal**, even for a previously proven DB.
   Failure to write the subsequent unknown journal cannot clear the in-memory veto.
4. First close/prove all CLI groups/API handles. Cleanup also refuses an empty or incomplete owned
   set, preventing empty-array vacuous absence claims. Before any DROP, validate every original
   OID/owner/comment/current DB and zero sessions; recheck identity/sessions before each DROP.
5. Use only **plain exact-name DROP** for fully proven identities. No prefix discovery, unknown
   adoption/drop, FORCE, backend termination or privilege DDL. DROP acknowledgement uncertainty
   vetoes further cleanup. Exact nonempty-name absence must be proved after drops before any
   removal/absence assertion. All remaining resources are retained on uncertainty.

Structured durable evidence records planned names, OIDs/owner OIDs, PIDs/slots and phases; it rejects
arbitrary fields/unsafe values and does not record environment values, argv, capability URLs or
credentials. Private CLI logs/config may contain sensitive diagnostics and must not be published.
This candidate never removes the entire workspace; even URL-bearing config deletion is withheld
unless runtime closure, complete ownership and exact absence have all been proved.

## Checks actually performed

All execution below was infrastructure-only; no node:test subprocess runner or actual fork:

| Check | Actual result |
| --- | --- |
| Direct pinned Node `policy.guard-test.mjs` | **71 PASS, 0 FAIL; realForks 0, Vitest imports 0, browser launches 0** |
| Direct pinned Node `--experimental-transform-types server.guard-test.mjs` | **73 PASS**, pure/mock only; sourceSnapshot/SQL/Vitest/browser all false |
| Direct pinned Node `--experimental-transform-types --check` | **13 infrastructure files**, exit 0 |
| `make-pins.mjs` then read-only `verifyPins()` | **304/304 pins match**, status UNAPPROVED |
| Candidate ignore check / absent execution artifacts | ignored; workspace/snapshot/stage/release/run/lifecycle artifacts absent |
| Read-only current Git filenames and historical PG names | 179 selected / 143 server / 36 pending client; all 21 PG names present |

New mocks cover split/stale/missing release gates, inert import, cache inverse/exact test definitions,
installed filter behavior, pre-spawn browser denial, dynamic inventory, collection mismatches,
zero-skip/todo/failed/retry result rejection, 21-PG reconciliation, create-ack loss (including second
DB), journal failure, identity capture failure, session/current-DB/OID/owner/comment guards, empty
ownership, DROP ack loss, exact absence, PG/API closure conjunction, accepted-policy bytes and
fsync ordering/redaction.

Initial mock iterations exposed Node strip-only rejection of the inherited lifecycle parameter
properties and an unsorted mock expected-file vector. Final checks use the explicit parent Node
transform-types flag and canonical expected-file sorting. These were harness/pure-policy iterations,
not application/Vitest/SQL executions. The parent flag is **not forwarded to CLI/worker execArgv**;
CLI still has exactly its `--require` guard and the worker's exact accepted vector.

Pin lineage: 287 upstream pin identities are recorded; **286** are runtime-verified unchanged and
the native Chrome binary's prior hash is preserved **as provenance only**. Server execution neither
probes nor requires that binary. Candidate files and additional installed filter/provider/approved
ownership infrastructure bring the executable pin manifest to 304. No native evidence is promoted.

### SHA-256 identities

| File | SHA-256 |
| --- | --- |
| driver.mjs | `f6eafa94a4ca1d73786285ab71f4f96f8061c895e3d9f558e8c1c8737e9888cb` |
| server-policy.mjs | `1bc1a533bb1ef4e658c528dc424561b2370d9621a1903134cd694a52b7bf236b` |
| ownership.mjs | `db5d1e04cb1b684c141cae0152f5c14ee3f8fea7e11eff92938e153d91563e29` |
| runtime.mjs | `3ca5963732f98109dd99d7b604e04f94093b298526c2ca4570ffc7c36c3e1285` |
| accepted-vitest-fork-policy.cjs | `be3bf93a14a0dffa28a53d2e4a42f2ceda13568e7c5935d99a6e6743f9836e66` |
| vitest-fork-policy.cjs (UUID-only operational delta) | `8082528155c8670714efd5f95bcd27fee90a77acba83f0a59d7fdc3209c34129` |
| isolated-e2e-runtime-guard.cjs | `808bcc0868245267cf7bf0f64394eeaece8fee2925a961329d033439a76a5a30` |
| pins.json (304 pins) | `1ac3a93f7e859a4b68a89f60387ad8831938bd95a6221146088d0d3975546af6` |
| upstream 0d pins.json (287) | `454b7e789774920c65246d53d248978f7814532ade503d77536aae429b8cc626` |
| fork-mock-results.txt | `529ec78f894084a996b56d3b674de586ecc1d37c090a603c611886c190da673d` |
| server-mock-results.txt | `d7580eb821475e2fdf1e5ae96f5fc823a1907be4a3913d227199fe05b5a01cdf` |
| syntax-results.txt (empty, all exits 0) | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` |

Pinned Node: `/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node`, v24.22.0,
SHA-256 `b468fb9c67427c9d3aec07ee1105e63020923a631a9a2a00beb71a7ba3768bfd`.

## Remaining explicit gates — NO automatic execution

1. **Independent review of this candidate's actual bytes**, including UUID-only operational policy,
   cache-only transform, no-browser/project selection, CREATE-intent global veto and all mock/static
   checks. The upstream 4cc acceptance is not acceptance of this driver. Artifact stays UNAPPROVED.
2. **Fresh source-snapshot release** supplied separately by parent, no application/test/source
   writers, current source work finally released. Release requires candidate id, fresh parseable
   `issuedAt` (age 0–300000 ms), UUID-shaped nonce, `parentRelease=true`,
   `sourceFinalReleased=true`, `noSourceWriters=true`, `independentReviewApproved=true`, exact
   `reviewedPinsSHA256`, **`authorizeSourceSnapshot=true`, `authorizeOneServerSuite=false`,
   `authorizeOneFullSuite=false`, `nativeBrowserAllowed=false`**. Only then may parent invoke
   pinned Node plus `--experimental-transform-types driver.mjs --stage --release-file <parent-file>`.
   This creates a coherent new snapshot and dynamic inventory; it executes no tests/SQL. No release
   file was created here.
3. **Parent independently reviews the resulting fresh snapshot/inventory**, including untracked
   files and all 21 PG paths. Missing paths, source/dependency drift or unexpected links block it.
   Source capture success alone does not authorize execution.
4. **A second fresh one-server-suite release**, a distinct nonce and exact staged `snapshotSHA256`
   plus reviewed pin hash, same parent/no-writer/final-source/review assertions, but
   **`authorizeSourceSnapshot=false`, `authorizeOneServerSuite=true`,
   `authorizeOneFullSuite=false`, `nativeBrowserAllowed=false`**. Parent explicitly supplies the
   maintenance URL outside artifacts. Only then may parent invoke pinned Node plus
   `--experimental-transform-types driver.mjs --execute-server --release-file <parent-file>`.
   A `wx` consumption receipt makes this one-shot. No such invocation occurred here.
5. **Future execution evidence:** actual fork/IPC/env compatibility, owned DB identity, migrations,
   preparation, server-only collection reconciliation, one actual server run, every assertion passed
   with zero selected-server skips/todos, all 21 real PG files present, source/root metadata stable,
   every runtime handle/group closed, and exact ownership/absence cleanup. Failures retain recovery
   resources rather than authorizing retries or policy widening. There is no PG PASS evidence yet.
6. **Client/native/E2E remain independently blocked/pending and separately authorized.** Native b2
   diagnostic is blocked on missing API-close handling for registration fallback; 406 repair is
   separate, private and in progress (parent context). This server mode does not import that native
   SDK path and grants it no permission. Full all-source green still requires the client dimension.

Parent reports no application/test source writers; root 9f round 6 is finished/restored (Themis EN,
grants/fixtures, browser closed). Its UI evidence remains partial, not archive/fresh-draft/late-vote
success. Parent also reports global Svelte **0 errors / 4 baseline warnings / 1245 files**, stable.
Those are context, **not checks rerun here** and not substitutes for either fresh release gate.
