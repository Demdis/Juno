# Private native fallback remediation history

## Candidate c5943d44-6a3e-4321-9f8e-47ac7e3495aa — UNAPPROVED

Prepared in response to B1 in `full-unit-native-diagnostic-review.md`. **No launch permission requested, inferred or consumed. No native attempt performed.** This is a new ignored private candidate, not an edit to the reviewed a87 candidate or the spent original 6c candidate. Independent b2 review must be renewed against these exact bytes before the parent considers any separate exclusive one-attempt authorization.

Candidate: `.dev/full-unit-native-fallback-c5943d44-6a3e-4321-9f8e-47ac7e3495aa/` (directory mode 0700; files mode 0600).

| Artifact | SHA-256 |
| --- | --- |
| `pins.json` | `1596ff502fc0775fda0567c42814622b2d32f87cdd35b7e223ce416fc18ae561` |
| `early-child.mjs` | `31425dc790831f7b60f66b9ccd589c32a16dcb04dad195f6be4a00d0e2f5c235` |
| `native-smoke.mjs` | `a394dbef4dcd283a180309fe3d4846ebff69a335e572ebfae91d2193e332ce8a` |
| `runtime.mjs` | `c34874aeaa162f962c47fce941245cf5cbfadd7d3d9bd6a8c3613a74981327c5` |
| `safe.guard-test.mjs` | `0b59edf8148180a14b109e08b8e31a565865de45d6c7eeda84d44e712bcb71d2` |
| `inventory.json` | `26ea02a91a80c3f5449cac670917ce663d8d6d0b8b45008208663b9d9b755697` |

### Narrow implementation

Read the actual old constructor fallback, `attach()`, `closeAPI()`, runtime caller and lifecycle helper before editing. The confirmed reviewer ordering was valid: registration throws before callback retention, a matching API attaches before cleanup, and the old independent fallback never calls it.

Only failure-path cleanup behavior changes in `early-child.mjs`:

- For a valid retained PID with failed registration, the independent handle starts `closeAPI()`, waits using the existing lifecycle `groups.wait` bound, attempts/stops/verifies that exact retained group independently even if API close rejects or stalls, then requires bounded API completion as an additional conjunction. Group-stop errors remain retained cleanup errors. No guessed PID, launcher group, discovery or broad kill is introduced.
- `requestAPIClose()` shares one promise across ordinary `closeAPI()`, fallback and late attachment. It captures the retained API object for its public close request, retaining an original API rejection exactly once. An API arriving while closing/interrupted still receives the best-effort request, including after cleanup already failed. A pending or rejected shared request is not retried/double-closed.
- If no API attached when `closeAPI()` resumes, it still fails. A later attachment gets its request but cannot retrospectively turn that failed cleanup into proof. The existing no-API registration-failure test still attempts exact-child cleanup and remains FAIL.

The fallback reuses `OwnedRuntimeGroups`' existing runtime wait seam (the TypeScript-private `wait` property is present at runtime); neither borrowed helper is edited. Production default remains the existing 5000 ms bound. The enclosing handle also keeps its existing bound: it can report failure before a stalled fallback finishes, but that does not cancel the fallback's subsequent exact-group stop. These are bounded proof/failure semantics, not a guarantee that a hung SDK or API eventually settles.

API process identity validation, child error/close latches, observer installation/restoration, native HTTP/every-socket closure and startup certainty are unchanged. Failed registration remains an observation failure and an unresolved lifecycle slot even when API and exact-group cleanup succeed. No partial-startup forgiveness, readiness promotion or native PASS claim is added.

`native-smoke.mjs` and `pins.mjs` change only candidate UUID. Preparation-only `make-pins.mjs` now verifies/inherits the complete old 260 pins plus their immutable manifest before adding this candidate's nine files. `diagnostics.mjs`, `runtime.mjs`, `isolated-e2e-lifecycle.ts` and `isolated-e2e-transport.ts` are byte-identical to a87. No flags, TMP policy, launch timeout, dependency installation or environment policy was changed.

### Mock/static verification

Used existing Node **24.22.0**, direct existing tsx loader, `TSX_DISABLE_CACHE=1`, `env -i`; no test-worker subprocess/package-manager command. Direct test invocation:

```sh
env -i PATH=/usr/bin:/bin TSX_DISABLE_CACHE=1 \
  /Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node \
  --import ./node_modules/tsx/dist/loader.mjs \
  .dev/full-unit-native-fallback-c5943d44-6a3e-4321-9f8e-47ac7e3495aa/safe.guard-test.mjs
```

- **32/32 PASS**, no failures/cancellations/skips/todos. Final captured duration 66.32275 ms in private `safe-tests.txt`.
- All **20 old tests/assertions byte-preserved**: removing the single inserted B1 test block yields exactly the old test file.
- Twelve added cross-product tests: API arrival before cleanup (reviewer's combined PoC), during cleanup while launch remains pending, during exact-group stop, and after cleanup has already failed; each with API resolve/reject/hang. All assert exactly one API request, exactly one stop of PID 424242, retained child/API, overall FAIL, unresolved `assertStopped`, separate primary/cleanup and one registration observation failure. Rejections retain the exact original API Error once; repeated attachment does not cause a second API close. Pre-attached API requests precede group stop; unavailable APIs are requested on arrival.
- Hang cases use deterministic **mock bounded-wait expiration**, not a production timer change. They prove independent stop despite unresolved API completion and continued FAIL; they do not prove a real API will resolve or native compatibility.
- Native process operations in these tests are mocks. Only the existing tiny loopback HTTP/idle/upgraded socket fixtures use native networking.
- All new `.mjs` files passed Node `--check`.
- `verifyPins()` passed **270/270**; old **260/260**, including the original **250/250**, were rehashed during preparation and remain inherited unchanged. a87 manifest remains `4ac38eaba467b4b46baa5af4cb3cd46a1dd12fdd6b1ab80865bbdd9748e2d431`; original manifest remains `bec21f6846336b5c33baf1f17a5b0dd0a5830fe245246401843cb847176b3e79`.
- Inventory covers 20 files, including synthetic fixtures from three local safe-test runs, source, manifest and safe test output. Inventory excludes itself to avoid recursion. Final inventory/mode/helper verification is recorded by the preparing agent; rerunning tests creates additional fixtures and would require a new inventory.

### Privacy, history and external disposition

Primary, cleanup and observation arrays stay separate; cleanup does not overwrite the primary failure. Journal schema remains enumerated phase/code, validated PID and integral count only: no env, argv, generic messages or capability URLs. Detailed raw Error serialization remains private exclusive mode-0600 only. Entry stdout remains fixed PASS/FAIL; no raw API rejection, native stderr, environment, capability or private diagnostic was printed or copied here.

No actual spawn/fork, BrowserServer, Chrome, SQL, sourceSnapshot, app invocation, prepare/build/sync, package manager/provider/download, release/receipt creation, signal, OS scan or commit. No original candidate, other candidate, root script, app or root test was edited. This is not a root-runtime observation: the supplied ParentRootSource global 0/errors 4 baseline and currentRoot runtime 6 DONE/closed/Themis EN/restored disposition remain unchanged. Separate 975 fork-policy/71-mock independent review and server-only df3 preparation are untouched. Historical original smoke FAIL and the a87 review finding remain history, not rewritten success.

**Disposition: UNAPPROVED; safe mock success is not native launch authorization.**
