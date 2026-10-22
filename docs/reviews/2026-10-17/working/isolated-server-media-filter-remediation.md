# Isolated server media-filter remediation — UNAPPROVED

Candidate: `.dev/server-unit-4dc7cf5c-ee94-4cd4-ac57-cb5f3fe80480/` (Git-ignored, directory 0700/files 0600).

340-pin manifest SHA-256: `3c826c07065ace1fd9895609cffe0aec079176056dc02d3212e09fa3d15037b7`.
Immediate predecessor: `.dev/server-unit-49d18a89-4945-4d97-87e3-ad9a4d5ab49f/`, 321 pins, manifest SHA-256 `5d2f4583230a6dac8dccb575476736116120ca574d05c1876f84ffdd4fe52acc`. All predecessor pins and its manifest remain pinned, including the older 304-pin lineage. No predecessor was changed.

## Narrow delta

The owning driver's `allowed(path)` is exported for direct pure checks and adds one early denial for directory segments named `media` or `evidence` anywhere beneath `docs/reviews/`. No global product-image exclusion. Exact driver inverse check proves all other driver bytes unchanged after UUID normalization. Operational UUID substitutions, pin generation/verification, and lineage normalization are the only supporting changes.

Runtime, ownership, accepted fork-policy reference, inherited 73-case server suite and 106-case journal suite are byte-identical to 49. The 71-case fork suite differs only by operational UUID. B1/B2 fixes are preserved unchanged.

Parent reports completed 14cc independent journal review: B1/B2 resolved, 71+73+106 inherited checks plus 113 additional actual fault/shutdown cases passed; B3 alone blocked staging because 49 evidence JPEGs (6,237,228 bytes) were accepted. Accepted journal review reference: [isolated-server-journal-safety-review.md](./isolated-server-journal-safety-review.md). That file was not yet present in this agent's worktree when read was attempted; the review outcome is attributed to the parent's explicit update, not a new independent verification here. This NEW filter still requires independent review.

## Verified checks

Direct pinned Node 24.22.0 with `--experimental-transform-types`; no test subprocess runner:

- `policy.guard-test.mjs`: 71 PASS, zero real forks.
- `server.guard-test.mjs`: 73 PASS, pure/mock only.
- `journal.guard-test.mjs`: 106 PASS, injected resource operations only.
- `lineage.guard-test.mjs`: PASS, prior 304-pin/upstream lineage and permissions preserved.
- `media-filter.guard-test.mjs`: PASS; concrete 49 Git-listed review JPEG filenames denied; nested media/evidence fixtures denied; 14 mixed modified/untracked source filenames and all 21 historical/current PG filenames allowed; review Markdown/SRT/tickets/SQL and product assets allowed; existing secret/generated path exclusions retained. Symlink/NOFOLLOW boundary unchanged by exact driver inverse.
- Filename-only inventory: unchanged 143 server / 36 client definitions; filtered selection exactly equals prior selection. No test bodies or root source bytes read to construct this inventory. Fixtures contain filenames only, with the PG subset from existing historical inventory metadata.
- Candidate mjs/cjs syntax: PASS.
- Pin generation and verification: PASS, 340 pins.

Check artifacts live beside the candidate: `media-filter-results.txt`, `fork-mock-results.txt`, `server-mock-results.txt`, `journal-mock-results.txt`, `lineage-results.txt`, `syntax-results.txt`, `pin-generation-results.txt`, `pin-verification-results.txt`.

No staging permission exists. No sourceState(ROOT), source snapshot/manifest capture, source copy, workspace creation, actual fork, SQL, Vitest, browser, SDK/app execution, build/sync, package manager/provider, commit, release, or credential read occurred. Product tests/config/defaults/runtime/DB/release behavior were not changed. Local credential reuse remains awaiting permission. Next action is parent-requested independent incremental filter/lineage review, not staging.
