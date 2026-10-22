# Independent verification — 14 moderator metadata only

**VERIFIED slice; no blocking findings.** This is not approval of full ticket 14 or a release. Prior 01 Access and 05 creation remain independently verified; their implementations were not reopened. Their server specs were included only as focused regression support.

## Candidate and exact production change

Candidate: `/var/folders/_7/px5lzgc975df7638q14ctdmw0000gn/T/juno-release-j87acj6_/candidate`.
Branch: `finish/ticket-01-access-guard`; HEAD: `b865449219fe04c546650c62bf36c90fb40041e2`.

Independently captured HEAD repository bytes and inspected the actual final diff. A complete-file equality assertion passed: final `organizations.ts` equals HEAD with exactly two replacements of the old organization-only participant-data check by awaited `hasConversationPermission(organizationId, conversationId, { participantData: ['read'] })`. These are the detail check after the scoped lookup/missing return and the list check after the statement-read guard, before its query. No other production bytes changed in this file. No SQL, guard, mapper, assessment, normalization, control lookup, mutation, type, or DTO changes were introduced.

Repository HEAD/preimage SHA-256: `c9d3800a5e5860b06a69c957379d56b8e4f10198ada4efcbfee748a08de2a5b5`.
Final: `3fce49b72e0fe141ffe58759ff0737253f50e117f825cfe28344331281dbdad6`.
New spec: `97c5aee4990d79e1ab911fafb94cd162bda6cc301bdcc276f37221a63c83b409`.

Read development, access-control and conversation-administration guidance, relevant callers and repository boundaries. Central ACL, role bundles, request repository, Vite configuration, package manifest and lockfile were independently compared byte-for-byte with HEAD and are unchanged. No new API, dependency, isolation setting, source-root helper, schema, role or permission is introduced.

## Security review

- Statement list/detail callers pass server-resolved organization and conversation IDs, not browser-selected authority. The admin boundary resolves organization slug through its repository; the conversation boundary resolves the scoped conversation. Each target repository method independently requires conversation `statement:read` before its first organization query. UI/layout permissions are not the final authority.
- Both statement SQL reads constrain organization and conversation; detail also constrains statement ID. Detail returns missing before checking metadata or performing auxiliary queries. Translation/vote/assessment reads retain their existing scoped predicates. Participant and member-author lookups retain organization scoping. Moderator lookup remains reachable only after the authorized, scoped statement and positive participant-data check.
- The existing central ACL first honors organization role permissions, then checks the exact conversation grant. Its moderator bundle permits scoped participant-data read; viewer does not. Owner/admin/global moderator behavior therefore remains unchanged, while scoped moderator metadata is corrected.
- Central ACL grant fallback relies on its provider for membership and active-grant validity. The actual request provider resolves current membership by organization plus authenticated user, returns no grants without membership, and filters grant rows by organization, member and null revocation timestamp. Neither changed call bypasses this boundary. This is source verification, not a database revocation-lifecycle test.
- Existing conditionals still redact author name/avatar, rejection fields and moderator user ID; member/provided author and moderator objects remain gated. Viewer paths do not perform private participant/member/moderator fetches. Existing canonical fields, assessment projection and vote normalization remain unchanged. No new cross-conversation read path was found.

## Independent ordinary test execution

A setup guard accepted only example environment files; no real environment/auth files were read. Commands used an explicit benign environment allowlist, existing official Corepack shims `/tmp/juno-creation05.Mzm1sd/bin`, Node `/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin`, and `COREPACK_HOME=/tmp/juno-release-execution-j87acj6_/corepack`, with Corepack network disabled. Pinned PATH was supplied for nested pnpm. No installs or dependency links/copies were made.

Direct and nested pnpm version probes both passed at **11.21.0**; nested Node passed at **v24.22.0**. Then normal `pnpm exec vitest run --project server` with exactly these seven existing/new files passed, exit **0**, **7 files / 86 tests**:

- `src/lib/server/repositories/organizations-statement-metadata.spec.ts` — **22 tests**
- `src/lib/server/organization-authorization.spec.ts`
- `src/lib/server/auth-permissions.spec.ts`
- `src/lib/server/repositories/organizations-authorization.spec.ts`
- conversation `access/page.server.spec.ts`
- conversation `layout.server.spec.ts`
- conversation `statements/new/page.server.spec.ts`

The new tests execute actual repository methods, actual central authorization and real role bundles. They verify both scoped-moderator positives, global roles, viewer redaction/private-query avoidance, exact scoped permissions, foreign scope and absent-grant denial before repository DB access, missing detail, provided-author fallback, assessment and vote mapping.

**Test limits:** fluent doubles dispatch rows by table and do not interpret SQL predicates, joins or projections. Consequently SQL isolation is supported by source inspection, not demonstrated by these doubles. DB interface casts are explicit test-boundary casts (`unknown` through the DB types); no production type loosening or `any` was added. The granted-role provider is a fixture, not a production membership/revocation integration. Revoked and participant cases both represent no current grant; no persistence lifecycle or concurrent revocation guarantee is inferred. These limits do not block this exact two-check change.

Inspected the author's existing negative-control capture without changing candidate code: **13 failed / 9 passed**, zero TypeError mentions. Both scoped-moderator positive failure blocks contain author and rejection metadata null diffs, consistent with the intended regression rather than invalid fluent behavior. Other failures include scoped-call assertions. This was evidence inspection, not an independently repeated negative run. The independent final-code 22-test pass and complete-file equality assertion establish the current restored state.

Author whole-suite/build/types/lint/localization results are reported in `finish-14-moderator-metadata.md`; they were not rerun or relabeled as independent evidence. No copy/catalog changes occur in this production diff.

## Preservation

Before/after captures independently confirm exactly **4 modified + 6 untracked paths**, unchanged porcelain status, empty staged diff, unchanged branch/HEAD and unchanged index SHA-256 `84c332a8f8208350d45d781e573ae3cf6165039435378dc67cc4f948a642d758`. All ten entry hashes equal exit hashes, including explicit inspection/hash of untracked files rather than relying on git diff.

C = `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]`.

| Path | Entry = exit SHA-256 |
| --- | --- |
| `C/access/+page.server.ts` | `582f454325af0c6dbabb0e58ca17788e777a7e8d85d0a7c31885a54a02e68a1c` |
| `C/access/page.server.spec.ts` | `9e84c9dcc0d0e3da48a798737fb41912dc6e0dbf92229d8903def3abc1b75af1` |
| `C/+layout.server.ts` | `bb370b00b99e7bdf73aaf20f176fd44f66f5629be6f53d5ecf3c8fdaa9223f71` |
| `C/statements/+page.svelte` | `647c07344b315e500565d43bb569bf1475787625c04ccd521354043bc7e08eb4` |
| `C/statements/new/+page.server.ts` | `af24455d46f76b15d2056b1795298f49697aea87424fcd7b7a2387262d31f988` |
| `C/layout.server.spec.ts` | `4cc6d27184cb67ca99cfc3e5c909d06231cb5c6291252dab5174fab892ff3071` |
| `C/statements/creation-permission.svelte.spec.ts` | `17a4d3c0cf10e805c5b247bac4a54a30df814c9bf150738a66722f4a5e658748` |
| `C/statements/new/page.server.spec.ts` | `4e190f50f448d1e259762f561b3639fba2e0d61c5604219496f1a672ae01b80c` |
| `src/lib/server/repositories/organizations.ts` | `3fce49b72e0fe141ffe58759ff0737253f50e117f825cfe28344331281dbdad6` |
| `src/lib/server/repositories/organizations-statement-metadata.spec.ts` | `97c5aee4990d79e1ab911fafb94cd162bda6cc301bdcc276f37221a63c83b409` |

Private captures: `/tmp/juno-verify14.zeerz8`, created mode 0700; shell captures created under umask 077 and verified mode 0600. No raw captures or sensitive fixture content are reproduced here.

Only this assigned report was intentionally written in Root. No code fixes, formatting, staging, commit, push, deployment, SQL, DB fixtures, browser/auth operations, app runtime, providers, new agents/workers, SDK or harness were used. No Root source/index/HEAD/runtime/auth/browser operations were performed. No lease was acquired and none remains held. No candidate browser claim is made; historical Root privacy/layout support is not fresh candidate evidence. Full transitions/CAS/ledger/table/schema/UI work, whole-release approval and production 0.1.20 are outside this verification.
