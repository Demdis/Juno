# Slice 05 — creation permission only

**Status: concrete tooling gate failure; NOT ready for independent review.** No next slice, commit, stage, push, or deployment. Writer/check leases released; no background checks remain.

## Candidate and preservation

Candidate: `/var/folders/_7/px5lzgc975df7638q14ctdmw0000gn/T/juno-release-j87acj6_/candidate`, existing branch `finish/ticket-01-access-guard`, initial HEAD `b865449219fe04c546650c62bf36c90fb40041e2`. Initial privately captured status was confirmed to contain exactly the two expected untracked Access files. Their hashes were explicitly confirmed after the creation edits:

- `access/+page.server.ts`: `582f454325af0c6dbabb0e58ca17788e777a7e8d85d0a7c31885a54a02e68a1c`
- `access/page.server.spec.ts`: `9e84c9dcc0d0e3da48a798737fb41912dc6e0dbf92229d8903def3abc1b75af1`

Paths above are relative to C = `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]`. No Access edits were performed. No git mutation commands, Root source/index/HEAD/runtime/auth operations, SQL, installs, provider calls, seeds, or workers were run. This report is the only intentional Root repository write.

## Exact intentional candidate writes

Three existing production files:

1. `C/statements/new/+page.server.ts`: RequestEvent import; shared trusted-slug resolution and awaited `statement:create` check; independently invoke helper from load and action before form parsing. Existing body trimming, language selection, translation, validation, logging and invalidation retained. Preimage load used parent data only; action resolved resources but relied on the later repository create guard.
2. `C/+layout.server.ts`: only three insertions: capability destructuring, corresponding `statement:create` query, returned `canCreateStatements` property.
3. `C/statements/+page.svelte`: only wrap existing Add anchor in the precise creation capability conditional. No Root moderation, terminology, status, table or hierarchy changes copied.

Three new ordinary Vitest tests:

4. `C/statements/new/page.server.spec.ts`: 27 route/action orchestration and form-regression cases, including trusted IDs, malicious parent/query/form IDs, allow/deny outcomes, both missing resources, earlier read denial, deferred authorization before parsing/mutation, validation, translation and conditional invalidation/logging.
5. `C/layout.server.spec.ts`: seven capability cases checking the exact permission request and independence from moderation.
6. `C/statements/creation-permission.svelte.spec.ts`: three normal Chromium component cases with complete typed PageData: owner Add link, create=false hidden with moderation false and true, inventory still visible.

No existing typed fixtures required edits; typecheck passed without suppressions or DTO loosening. New server mocks follow existing route-test partial-event conventions. Role labels describe mocked authorization outcomes, not fresh full-stack role-policy coverage. Source inspection confirmed owner/admin create and global/scoped moderator exclusion; repository create already authorizes, so no unauthorized-persistence claim is made.

## Actual checks and blocker

Installed pinned Node 24.22.0 and pnpm 11.21.0 were invoked from existing private tool locations, with allowlisted environment and default DB opt-ins absent. `.dev.vars` and runtime `.env` files are absent; `.env.example` is permitted. Preparatory guard initially rejected the example file and was narrowed before successful execution.

- `pnpm check`: exit 0, **0 errors / 4 pre-existing warnings**.
- Focused ordinary server Vitest: exit 0, **5 files / 56 tests passed** (includes preserved Access and baseline authorization tests).
- Focused standard Chromium: exit 0, **1 file / 3 tests passed**.
- Fresh whole ordinary `pnpm test`: exit 0, **113 files passed / 16 skipped; 571 tests passed / 75 skipped**. These are measured whole-tree counts, not summed focused counts.
- Official `pnpm i18n:compile`: exit 0, success.
- Prettier write on the three new specs: exit 0; no unrelated files formatted.
- Final exact-six-file Prettier check, ESLint and Node build: **exit 1 each**, with private captures classifying **ENOENT / spawn pnpm**. These final gates have NOT passed. Investigate the strict allowlisted PATH's missing pnpm executable using the already installed pinned tool, without installing/upgrading or changing source/configuration. Earlier normal checks ran via direct pinned pnpm entry point; package subprocess resolution needs examination.

Final diff whitespace, complete final HEAD/index/status verification and per-file preimage/final hashes were not completed before handoff. They remain required alongside rerunning the failed normal gates. Do not interpret passing full tests as bypassing those gates.

## Localization and limits

Read translate skill and i18n guidance. No new visible copy or message keys were introduced; the production patch retains existing messages and Add label. Official compile passed. Explicit six-locale key parity audit remains to be recorded; no catalogs or generated sources were manually edited. No candidate authenticated runtime/non-English journey was run, no new app server or browser SDK harness was created. Prior Root runtime evidence is historical, not rerun here. Full 05 overview hierarchy is explicitly outside scope.

Private owner-only captures: `/tmp/juno-creation05.Mzm1sd`; shell captures created under umask 077 and directory 0700. Do not print raw captures or helper source. Resume only this slice, verify exact source scope and Access hashes again, resolve pinned subprocess tool discovery, finish hashes/whitespace/localization/checks, then request independent review before proceeding.

## Tooling-gate resolution — ready for independent review

**READY FOR INDEPENDENT REVIEW for creation permissions only.** This addendum supersedes the initial blocked status, while preserving the initial failed launches as historical evidence. No feature/source/package/lockfile changes were made during this resumption.

### Environment-only resolution

The strict PATH omitted a callable `pnpm` for ordinary child process resolution. Used the **already installed official Corepack** `enable pnpm --install-directory` mechanism to create shims exclusively in owner-private `/tmp/juno-creation05.Mzm1sd/bin`. Prepended that directory and the already installed Node 24.22.0 bin to the command-specific allowlisted system-tool PATH. Retained the existing private Corepack cache; network disabled. No global shim/config mutation, host auto-update, package install, synthetic wrapper, replacement SDK or source workaround.

Verified both direct pinned `pnpm --version` and nested ordinary `pnpm exec pnpm --version` resolve **11.21.0**; nested Node resolves **v24.22.0**. An initial overly strict version-log equality assertion was adjusted to require exactly the expected version line plus successful process exit, rather than assume no other benign launcher output. The actual versions were correct. No credential/database/provider environment variables were added; `.dev.vars` and runtime `.env` absence guards remained enforced.

### Completed remaining gates

| Gate | Actual exit | Result |
| --- | ---: | --- |
| Exact six-file Prettier check | 0 | All six 05 files pass; no formatting changes necessary |
| Exact six-file ESLint | 0 | Pass |
| Normal `pnpm build:node` | 0 | Production Node build passes |
| Tracked `git diff --check` | 0 | No diagnostics |
| Five untracked files, individual `git diff --no-index --check /dev/null FILE` | 1 each | Expected added-file difference exit only; every stdout/stderr diagnostic capture empty |

Prior measured ordinary tests remain **571 passed / 75 default skips**, 113 files passed / 16 skipped, for the whole exact 01+05 tree. Focused server **56 passed** and focused standard Chromium **3 passed** are separate runs, not added to the whole-suite totals. Previous successful typecheck **0 errors / 4 baseline warnings** and official i18n compile remain unchanged. No candidate source bytes changed in this resumption, so no duplicate full/focused execution was necessary. The original whole-suite run already followed formatting of the new specs. No actual authenticated runtime/browser journey is claimed.

### Final scope, preservation and localization

Verified branch `finish/ticket-01-access-guard`, HEAD `b865449219fe04c546650c62bf36c90fb40041e2`, empty staged diff, and **exactly eight nonignored paths**: three modified production files and five untracked files (the three new 05 specs and two preserved 01 files), all enumerated above. No existing fixture files changed. Access hashes remain byte-identical to the supplied values. New specs and Access files are absent at HEAD, not empty tracked preimages. Generated build/compiler outputs remain ignored.

Scoped localization audit found **22 existing directly used message keys** across the three production files. All are present in each configured locale **en, cs, sk, pl, hu, uk**, with matching interpolation placeholders. Registered absent unrelated domain files were not treated as missing scoped keys; the actual 22-key checks passed across all six catalogs. No new copy, keys, catalogs or manually edited generated files. No new authored content was moved to platform messages. Existing baseline authorization wording remains outside this narrow patch.

All writer/check leases are released; all commands completed. Nothing staged, committed, pushed or deployed. No Root source/index/HEAD/runtime/auth/browser changes, SQL, providers, worker jobs, new dataset, E2E or alternate harness. This is not completion of the wider 05 overview hierarchy. Parent independent diff review and verification remain required before any next slice.

### Final SHA-256 manifest

Paths relative to C; `missing` means absent at HEAD.

| Path | HEAD preimage SHA-256 | Final SHA-256 |
| --- | --- | --- |
| `access/+page.server.ts` | missing | `582f454325af0c6dbabb0e58ca17788e777a7e8d85d0a7c31885a54a02e68a1c` |
| `access/page.server.spec.ts` | missing | `9e84c9dcc0d0e3da48a798737fb41912dc6e0dbf92229d8903def3abc1b75af1` |
| `+layout.server.ts` | `d2800344c8f99d7ad1fb5cb8ccc0310e0083a99df0b86265898a4d88da29afb6` | `bb370b00b99e7bdf73aaf20f176fd44f66f5629be6f53d5ecf3c8fdaa9223f71` |
| `statements/+page.svelte` | `a0165d9ade26e1ce0324f3b6806ed028dae8157907c86e87cce8735beea5326a` | `647c07344b315e500565d43bb569bf1475787625c04ccd521354043bc7e08eb4` |
| `statements/new/+page.server.ts` | `efd3101f5e3873fbd2f4d64e1c74b4a80118bfe1ab82f1a9cab54320579f527e` | `af24455d46f76b15d2056b1795298f49697aea87424fcd7b7a2387262d31f988` |
| `layout.server.spec.ts` | missing | `4cc6d27184cb67ca99cfc3e5c909d06231cb5c6291252dab5174fab892ff3071` |
| `statements/creation-permission.svelte.spec.ts` | missing | `17a4d3c0cf10e805c5b247bac4a54a30df814c9bf150738a66722f4a5e658748` |
| `statements/new/page.server.spec.ts` | missing | `4e190f50f448d1e259762f561b3639fba2e0d61c5604219496f1a672ae01b80c` |
