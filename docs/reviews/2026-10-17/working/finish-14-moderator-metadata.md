# Slice 14 — moderator metadata only

**READY FOR INDEPENDENT REVIEW.** Only the two repository metadata permission checks and one ordinary regression spec were added. No transition/table/layout work, commit, release, staging, push or deployment. Production 0.1.20 is unchanged. All commands completed; no writer/check lease was created or remains held by this agent.

## Candidate / preimage

Candidate: `/var/folders/_7/px5lzgc975df7638q14ctdmw0000gn/T/juno-release-j87acj6_/candidate`.
Branch remains `finish/ticket-01-access-guard`; HEAD remains `b865449219fe04c546650c62bf36c90fb40041e2`.
Before edits, privately captured full porcelain status, all eight source hashes, HEAD and index hash. Initial status: exactly three modified and five untracked paths. Final status: exactly four modified and six untracked paths, precisely prior eight plus the two paths below. Staged diff remains empty; index SHA-256 remains `84c332a8f8208350d45d781e573ae3cf6165039435378dc67cc4f948a642d758`.

Repository preimage equals its HEAD bytes, SHA-256 `c9d3800a5e5860b06a69c957379d56b8e4f10198ada4efcbfee748a08de2a5b5`. Verified final bytes equal that complete preimage with **only two exact replacements**, not a Root file copy:

- `findStatementById`: after the scoped statement lookup and missing-result return, replace organization-only participant-data `has` with awaited `hasConversationPermission(organizationId, conversationId, { participantData: ['read'] })`.
- `listStatements`: replace the same participant-data check following its existing statement-read guard.

Both use Root's existing formatting. All SQL/projections, guards, private control lookups, mappers, moderation assessment loading, body/status/return fields and other methods are byte-preserved. ACL, roles, ledgers, CAS, UI, schema and locale files were not changed.

## Ordinary regression coverage

New `src/lib/server/repositories/organizations-statement-metadata.spec.ts`: **22 passing tests** executing the actual two repository methods and actual central authorization/role bundles, with partial fluent database doubles. No DTO casts or `any` were introduced. Reviewed existing repository authorization, central authorization and role specs and the real grant policy.

For both methods, scoped moderator has organization participant-data permission false but scoped permission true and retains author/rejection projections; detail also retains member author, avatar, moderator and vote normalization. Owner/admin/global moderator remain allowed. Scoped/global viewers receive the same null redactions and trigger no participant/member/moderator private fetch. Exact trusted organization/conversation and permission requests are asserted for both guards and metadata checks. Foreign conversation/organization, absent revoked grant and participant-only access deny before any DB select. Revocation is represented by the current grant provider returning no grant, not a persistence/revocation lifecycle test. Missing detail exits before metadata/auxiliary fetches. Provided-author fallback is covered. Moderation projection remains intact.

### Expected negative control (not an actual gate failure)

Temporarily restored only the two old checks, ran the new ordinary server spec, then restored both exact new hunks. Measured **13 failed / 9 passed**, exit 1, zero TypeErrors. Privately inspected both scoped-moderator positive cases: assertion diffs show metadata redacted to null, not a broken DB double. Other failures include exact scoped-call expectations. Restored-source new spec: **22 passed**, exit 0. Final complete-file replacement assertion confirms restoration.

## Actual checks

Used existing official Corepack shims `/tmp/juno-creation05.Mzm1sd/bin`, existing Node `/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin`, private Corepack cache `/tmp/juno-release-execution-j87acj6_/corepack`, with per-command allowlisted PATH and network disabled. Direct and nested `pnpm exec pnpm --version` both exit 0 and resolve **11.21.0**; nested Node is **v24.22.0**. No installs, global tool changes or Root dependency copying/linking. Default DB opt-ins and credentials absent. Guard permits example files only; initial overly narrow guard rejected `.env.staging.example` before package commands, then was corrected without reading environment contents.

| Gate | Exit | Measured result |
| --- | ---: | --- |
| Focused normal server Vitest | 0 | 7 files / 86 tests passed: new repository spec, organization authorization, role policy, repository authorization, prior 01 Access and prior 05 route/layout specs |
| New spec after negative-control restoration | 0 | 1 file / 22 tests passed |
| `pnpm check` | 0 | 0 errors / 4 existing warnings |
| Exact two-file Prettier check | 0 | Pass; only new spec was formatted |
| Exact two-file ESLint | 0 | Pass |
| Official `pnpm i18n:compile` | 0 | Pass |
| Normal `pnpm build:node` | 0 | Production Node build passes |
| Fresh whole ordinary `pnpm test` | 0 | **114 files passed / 16 skipped; 593 tests passed / 75 default skips**, including standard Chromium |
| Tracked `git diff --check` | 0 | Pass |
| Six individual untracked-file whitespace checks | 1 each | Expected added-file difference; all diagnostic captures empty |

Whole-suite counts were measured, not summed from focused runs. All captures stayed outside candidate in owner-private directory `/var/folders/_7/px5lzgc975df7638q14ctdmw0000gn/T/juno-metadata14.ev_f4w94`, with shell captures created under umask 077. No raw test/helper/auth output is included here.

## Full preservation / final manifest

C = `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]`.
All following **eight entry source hashes equal their final hashes byte-for-byte**, preserving independently verified 01/05:

| Path relative to C | Entry = final SHA-256 |
| --- | --- |
| `access/+page.server.ts` | `582f454325af0c6dbabb0e58ca17788e777a7e8d85d0a7c31885a54a02e68a1c` |
| `access/page.server.spec.ts` | `9e84c9dcc0d0e3da48a798737fb41912dc6e0dbf92229d8903def3abc1b75af1` |
| `+layout.server.ts` | `bb370b00b99e7bdf73aaf20f176fd44f66f5629be6f53d5ecf3c8fdaa9223f71` |
| `statements/+page.svelte` | `647c07344b315e500565d43bb569bf1475787625c04ccd521354043bc7e08eb4` |
| `statements/new/+page.server.ts` | `af24455d46f76b15d2056b1795298f49697aea87424fcd7b7a2387262d31f988` |
| `layout.server.spec.ts` | `4cc6d27184cb67ca99cfc3e5c909d06231cb5c6291252dab5174fab892ff3071` |
| `statements/creation-permission.svelte.spec.ts` | `17a4d3c0cf10e805c5b247bac4a54a30df814c9bf150738a66722f4a5e658748` |
| `statements/new/page.server.spec.ts` | `4e190f50f448d1e259762f561b3639fba2e0d61c5604219496f1a672ae01b80c` |

HEAD preimages for the three tracked prior files: layout `d2800344c8f99d7ad1fb5cb8ccc0310e0083a99df0b86265898a4d88da29afb6`; statements page `a0165d9ade26e1ce0324f3b6806ed028dae8157907c86e87cce8735beea5326a`; creation route `efd3101f5e3873fbd2f4d64e1c74b4a80118bfe1ab82f1a9cab54320579f527e`. Confirmed the other five paths absent at HEAD using `ls-tree`, not empty tracked preimages.

Additional final paths:

| Candidate path | Entry / HEAD | Final SHA-256 |
| --- | --- | --- |
| `src/lib/server/repositories/organizations.ts` | `c9d3800a5e5860b06a69c957379d56b8e4f10198ada4efcbfee748a08de2a5b5` | `3fce49b72e0fe141ffe58759ff0737253f50e117f825cfe28344331281dbdad6` |
| `src/lib/server/repositories/organizations-statement-metadata.spec.ts` | missing | `97c5aee4990d79e1ab911fafb94cd162bda6cc301bdcc276f37221a63c83b409` |

## Translation / limits

Read development, access-control, conversation-administration, frontend conventions, translation skill and i18n guidance. Audited this code-only production diff: no visible platform copy, messages, accessibility text or authored-content translation changes. No catalog/generated source edits; official compiler passed. Prior 01/05 copy is byte-preserved and its localization audit remains in the prior report.

No actual candidate authenticated browser journey is claimed. Historical Root privacy/layout evidence was not reused as fresh evidence. No new app server, E2E/private harness, SQL, seed, user fixtures, external provider, worker or queue operations. Root shared source/index/HEAD, local runtime, saved auth and browser were untouched; this report is the only intentional Root write. Full 14 transitions/table/layout and current production are explicitly outside this slice. Independent review must happen before the parent chooses any next item.
