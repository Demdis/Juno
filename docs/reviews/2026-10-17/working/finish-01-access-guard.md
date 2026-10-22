# Ticket 01 — bounded access-page load guard candidate

Status: **ready for independent review; uncommitted**. This is only the route-local guard slice, not closure of ticket 01/19 or feature-discovery 03. Candidate writer/check leases released at handoff; no checks remain running.

## Candidate and preimage

- Candidate: `/var/folders/_7/px5lzgc975df7638q14ctdmw0000gn/T/juno-release-j87acj6_/candidate`.
- Created new local branch `finish/ticket-01-access-guard` using normal `git switch -c` from `b865449219fe04c546650c62bf36c90fb40041e2`.
- Verified clean worktree and exact base before switching. Base/unchanged HEAD tree: `61c3fd8f5f3911d14602d0edeff2a1c86ea5c55c`.
- Both files below were **missing**, not empty, in the candidate release preimage. No zero-byte-file claim.
- Retained candidate's existing separate dependencies and pinned tool cache; no install, root node_modules link/copy, package upgrades, or configuration changes. Verified Node `24.22.0` and pnpm `11.21.0`.

## Exact source scope

Only these two new, unstaged/untracked candidate files were added, byte-for-byte equal to the reviewed root sources:

1. `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/access/+page.server.ts`
   - SHA-256: `582f454325af0c6dbabb0e58ca17788e777a7e8d85d0a7c31885a54a02e68a1c`
2. `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/access/page.server.spec.ts`
   - SHA-256: `9e84c9dcc0d0e3da48a798737fb41912dc6e0dbf92229d8903def3abc1b75af1`

Final verification: unchanged HEAD/base and index; no tracked candidate diff; exactly these two nonignored untracked paths. Standard tools generated only ignored build/compiler output. No stage, commit, push, or deploy. Root source/index/HEAD, server, browser, authentication, and database were not mutated by this work. This report is the only repository audit file written outside the candidate.

## Baseline compatibility and implementation

Read baseline request-bound repository, organization authorization/specs, repository authorization specs, permissions, Vitest configuration, and localization configuration before testing. Baseline already exposes `findOrganizationBySlug`, organization-scoped `findConversationBySlug`, typed `requireConversationPermission`, and `conversationAccess: ['manage']`. Conversation lookup retains its existing read authorization.

The load independently resolves slugs, uses trusted resolved IDs, preserves existing localized 404s, **awaits** the repository management permission, then returns `{}`. No parent authority, browser IDs, role parsing, grants/schema/repository changes, or new UI text. Existing remote/repository guards already protect access data and mutations; no demonstrated data leak is claimed.

Nine route tests cover allowed owner/admin repository outcomes, denied scoped viewer/moderator/participant outcomes, earlier read denial, both localized 404 paths, malicious parent/query IDs, and deferred permission completion. Role labels are mocked boundary outcomes, not fresh role-policy/runtime coverage.

## Normal project checks

All actual project gates below passed on the candidate; each exit was captured privately before any output was summarized.

| Check | Exit | Measured result |
| --- | ---: | --- |
| Focused ordinary Vitest server run: new route + organization authorization + repository authorization | 0 | 3 files / 22 tests passed, including exactly 9 new route tests |
| `pnpm i18n:compile` (official Paraglide compiler) | 0 | Success |
| `pnpm check` | 0 | 0 errors; 4 warnings in 3 unchanged Svelte files outside this slice |
| Prettier check, exact two files | 0 | Pass |
| ESLint, exact two files | 0 | Pass |
| `git diff --check` | 0 | Pass |
| Added-file `git diff --no-index --check /dev/null <file>` | 1 each | No whitespace diagnostics; no-index reports added-file differences with exit 1 |
| `pnpm build:node` | 0 | Production Node adapter build passed |
| Normal whole `pnpm test`, standard server + Playwright Chromium projects | 0 | **110 files passed / 16 skipped; 534 tests passed / 75 skipped (609 total)** |

Typecheck warning locations: account settings line 11 (two warnings); voting conversation page line 63; new-statement page line 20. No unrelated fixes were made.

Before the whole test run, reviewed default DB test setup and verified absent `.dev.vars` and runtime `.env` files. All 20 DB-opt-in setup readers use explicit URL environment variables or the absent local dev-vars file. Commands inherited only benign tool environment; no real DB URLs, provider/auth credentials, or integration opt-in flags were inherited. Normal default DB skips remained in force. No E2E, SQL, seeds, providers, shared worker/application startup, private/native harness, or production/staging operation was run.

Two preparatory bookkeeping assertions were corrected with evidence, without retrying failed project gates: the DB-reader count was measured as 20 rather than an erroneous assumed 22 (whole Vitest had not started), and the extra no-index whitespace check accepts its documented differences exit 1 only when diagnostic output is empty. The ordinary project gates were not skipped or altered.

## Scoped translation audit

Loaded the translate skill and i18n documentation. Audited both new files: production uses only existing `organization_admin_organization_not_found` and `organization_admin_conversation_not_found` keys. Confirmed both keys already exist in the organization-admin domain for every configured locale: en, cs, sk, pl, hu, uk. No catalog/domain/key changes or translations were necessary; fixture strings are test-only. No organization-authored content was moved into platform messages. Official compile, normal typecheck, focused lint/format, and normal whole tests passed. No generated source was edited manually.

## Evidence and limits

Private owner-only captures: `/tmp/juno-access-guard.ysOHSt` (directory 0700; captures created under umask 077). Public evidence here contains only technical paths, statuses, counts, and validated hashes; no raw private captures, helper source, identities, secrets, or errors/stacks.

Fresh runtime/authentication review remains the independent reviewer's next step; the author did not reuse saved root auth or alter roles. Previously reported root runtime evidence was not rerun and is not presented as new candidate evidence. No full-ticket or release completion claim. Candidate's two source files remain uncommitted for independent diff review.
