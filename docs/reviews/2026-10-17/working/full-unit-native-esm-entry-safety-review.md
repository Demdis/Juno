## Independent incremental review — conditional safety recommendation

**No blocking incremental safety defect found at the exact bytes below.** The parent may consider **ONE fresh, exclusive, isolated `about:blank` native smoke**, subject to separate explicit authorization and independent inspection of its exact external launcher/environment/release.

**This is not execution permission, a release, native/client compatibility proof, or full/E2E approval. All three previous native invocation permissions remain SPENT.**

Candidate:
`/Users/beowulf/code/demdis/juno/.dev/full-unit-native-esm-88c770fd-8dd3-4d67-b629-37ea74e8e5bf/`

**No canonical report, source, candidate code, pins, or Root metadata was written.** Canonical persistence remains deferred until the parent resumes this reviewer after SOURCE capture ownership is released. Suite reruns created only permitted ignored synthetic fixture trees.

### Exact binding

| Artifact | Independently verified SHA-256 |
|---|---|
| `pins.json` | `7ae16a9cc0549ef3512d19ca8f2f8ca1277bde05cfe8daf241f00b8de601748a` |
| `native-smoke.mjs` | `5c757e39932706f518fa3373c9ab56957d21b9cf51eba045ce17355df2acbdf0` |
| `chromium-loader.mjs` | `6ae0f545b07346b23cc420c3d18e4d5dd906412c35bcb8f189d70778c07fb3bb` |
| `public-entry.mjs` | `45af283a76a4cdbd1ca4495208db4d2749fc788542a78d3df454d6a63de8082d` |
| `pins.mjs` | `09ec99c44e8c5747e4f604f6013f0d3708b6f70c66b76ae8477ce3767b8ee5bc` |
| `make-pins.mjs` | `40ea58233a5524f7c4217ab45b7895257f33ea376d13514389e923c00f7cb2a0` |
| `entry-gate.mjs` | `d2a753b0f8f274ba076286393b4da719a1ae4f9f9507c2cc61f4473309064e2f` |

Installed public SDK targets, relative to repository root:

| Artifact | Independently verified SHA-256 |
|---|---|
| `node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs` | `a0f5715ea22354f922791a9c53dc012d5d5c067ff9cc4cd35ffb7cd272071a9f` |
| `node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/package.json` | `ca170ec143a88ed3043ac953eb3b2377b2b97304104f4e1e23316684ce2c35af` |
| `node_modules/.pnpm/playwright-core@1.62.1/node_modules/playwright-core/index.mjs` | `3d36e2132d3c8b62397d23f0bb4177336aaee503203ae2a2c90fbeb5bf3317dd` |
| `node_modules/.pnpm/playwright-core@1.62.1/node_modules/playwright-core/package.json` | `07c47543631fef9508760365dee9fbe958c562093ec8d122543949ed231f233f` |

Any changed implementation or manifest requires renewed review.

### Findings

**The narrow loader remediation matches the known third failure.** Direct diff inspection confirms that the smoke changes are the UUID, loader import, and callback wiring. The callback imports the public ESM entry lazily, validates a named non-null Chromium object with callable `launchServer` and `connect`, assigns that same object to the outer variable, and returns it. Method receivers remain intact. There is no arbitrary default fallback, eager SDK import/cache, retry, dependency upgrade, or alternative private SDK entry.

The production callback still executes **after early-child observer installation and inside native HTTP capture**. Existing runtime, observer, entry gate, diagnostics, lifecycle, transport, launcher plan, and both historical suites are byte-identical to 6d60.

**Public manifest binding fails closed.** Both package names/versions, exact `./index.mjs` public import declarations, manifest/entry hashes, regular-file identities and canonical realpaths are checked. Core dependency version and resolution bind to the unchanged installed Core root. Symlink/escape/CJS branches are rejected. Malformed declarations fail at pin verification before native body/launch; the entry boundary exposes only its fixed safe phase/code. Importer exceptions remain body-private rather than being falsely described as sanitized loader-contract errors.

**Unchanged safety contracts remain unchanged, not newly proven.** Early retained PID, API/exact-group fallback, native HTTP **and all accepted/upgraded socket closure**, startup certainty AND, eleven-key launcher environment, nine-key browser filter, six-field release, exclusive one-use receipt, and permanent failure on uncertainty are preserved.

The accepted entry-privacy limitation remains: pre-body failures retain fixed `status/phase/code`, **not raw initiating exceptions**. Raw SDK/body errors remain in exclusive private mode-0600 diagnostics. Prior fallback timing/identity limitations remain applicable.

### Independent checks completed

Used installed Node **v24.22.0**, direct scripts and existing absolute tsx loader under the complete explicit eleven-key `env -i` environment; no `node --test` subprocess runner.

- Historical suite: **32/32 PASS**, 53.551958 ms.
- Entry suite: **46/46 PASS**, 85.5115 ms.
- New ESM suite: **11/11 PASS**, 10.601625 ms.
- All suites: zero failed, cancelled, skipped, or todo.
- Syntax: **17/17 PASS**, without executing those files.
- Actual `verifyPins()`/final checker: PASS.
- Separate independent rehash: **302 unique pins**, exact historical **284-entry prefix**, **294 snapshot hashes/modes**, and **81 historical hashes/modes** preserved.
- Historical **250/260/270/284** pin sets preserved; historical 32 assertion bodies/helpers reconstruct exactly, and the entire 46-test file remains unchanged.
- **Three additional loader edges PASS:** throwing `launchServer` getter, throwing `connect` getter, and importer rejection; no assignment on failure.
- **Thirty independent in-memory manifest rejection cases PASS**, plus one valid case: wrong names/versions/dependency, missing or malformed exports, CJS/escape/nested import declarations, wrong Core root, missing/hash-invalid pins, noncanonical paths, and non-file targets. These used mock filesystem bindings, not installed-file mutations.
- No live receipt, release-execution artifact, primary/body diagnostic, or lifecycle journal exists in the candidate.

A **separate import-only process** reran actual SDK shape measurement under the explicit eleven-key environment, without importing smoke/runtime or calling launch/connect:

- Old file-URL CJS namespace named `chromium`: **undefined**.
- Public ESM named `chromium`: **object**.
- `launchServer` / `connect`: **functions**.
- Named/default Chromium identity: **true**.
- Old/new default-object identity: **true**.

This corroborates the **third known callback failure**, not the original first lost cause. That first cause remains LOST; no historical failure becomes PASS.

### Remaining conditions

Actual observer/SDK/native spawn, readiness, BrowserServer, connection/page functionality and cleanup compatibility remain **UNPROVEN**. Any future single attempt requires fresh authorization binding this UUID and exact manifest/smoke hashes, an inspected env-i launcher, exclusive observer ownership, full-suite authorization explicitly false, and external accounting that spends the invocation even on pre-receipt failure. No automatic retry or continuation follows.

No native launch/connect, smoke/main execution, real child spawn/fork, browser, release generation, app/SQL/provider activity, stage/source capture, build/sync, package manager, commit, or canonical write occurred.
