# Independent narrow browser-cache review

## PASS — READY_FOR_OWNED_SMOKE

Reviewed the seven changed infrastructure paths on Candidate HEAD b865449219fe04c546650c62bf36c90fb40041e2 against the author initial/final captures and prior independent source-safety handoff. The initial author snapshot binds to that safety review; the current full 163-path capture binds exactly to the author final capture. Only the seven declared paths differ from the author initial hashes. No feature or source edits were performed.

The typed nonsecret cache field is validated before resource execution. Resolution requires an existing canonical directory; public pinned @playwright/test Chromium metadata is obtained in a fresh ordinary Node process using the exact private parent Playwright environment. Executable realpath containment, regular-file and execute-access checks reject absent revisions and escaping links. No alternative revision, arbitrary executablePath, stable-channel fallback, SDK-private import, download, copying or linking was introduced. Standard chromium channel selects full Chromium with ordinary headless behavior, matching executablePath metadata rather than assuming a headless-shell cache.

Cache handling is metadata-only and is not included in owned cleanup. The explicit standard cache key goes only to parent Playwright/browser selection, not build, Wrangler, embed, bootstrap/cleanup Docker or config-time Docker inspection. Private HOME/TMPDIR and fresh nonpersistent contexts remain intact. Parent/build maps contain no runtime credentials or full lease. Worker expected-lease serialization excludes only the new cache field. Existing database equality/proof, preparation ordering, cleanup receipt/signal, mode/Sentry and dotenv guard boundaries are unchanged; their prior independent review remains the owning evidence rather than a repeated 17-file audit.

## Independent checks

One normal pinned server-project Vitest invocation: **113 passed, five files passed, exit 0**. Existing safety assertions remain with fixture/adaptor updates; nine new cache cases cover invalid/unavailable inputs, pre-resource failure, exact environment, containment, missing executable/permissions and metadata-only behavior. No retry or whole-unit repeat. Author scoped lint/format and normal types (zero errors/four existing warnings) are accepted by exact final-hash binding; not rerun. No Vite/Kit change is present in this seven-path delta.

## Preservation and execution limits

Private evidence: /tmp/juno-cache-review-private. Before and stage1-after retain full 163-path hashes/status, HEAD, raw binary index and NUL stage-entry serialization (998 entries). Candidate is identical across this review/test interval. All 146 immutable source hashes and nine frozen schema/migration reference hashes match. Root metadata is captured over this actual interval only; no historical/shared-worktree stability or saved-auth equality is claimed. No Root state, runtime or saved authentication was inspected or changed. This report is an intentional authorized Root write after the stage1 capture.

No actual resource/browser launch occurred during stage1. The current parent authorization permits one normal focused owned auth smoke after this PASS; its result belongs in the acceptance report. Prior privacy/process, historical HTTP-cause and Root-drift limits remain OPEN. This is not feature completion, upgrade certification or release approval.

Actual Root metadata/status/captured-file comparison is equal for the stage1-before/stage1-after interval, before this authorized report write. The subsequent single authorized attempt preserved all Candidate hashes/status/HEAD/index/stage entries as well; see acceptance report. No global or historical equality is implied.
