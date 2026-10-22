# Independent verification — 05 creation-permission slice only

**VERIFIED: no blocking findings in this exact slice.** This is not wider 05 completion, release approval, or authorization to proceed to another slice.

## Candidate and exact scope

Reviewed candidate `/var/folders/_7/px5lzgc975df7638q14ctdmw0000gn/T/juno-release-j87acj6_/candidate`, branch `finish/ticket-01-access-guard`, HEAD `b865449219fe04c546650c62bf36c90fb40041e2` (supplied prodstage 0.1.20 baseline).

C = `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]`.

Independently enumerated exactly eight nonignored changed paths: three modified production files, three untracked new 05 specs, and the two preserved untracked Access files. Explicitly read all three new 05 specs; did not rely on tracked diff to discover tests. Index empty before and after. Candidate HEAD, index, all eight source hashes, complete tracked diff, and exact status were unchanged after independent checks.

## Findings and source proof

No concrete security, behavior, or scope regression found.

- **`C/statements/new/+page.server.ts:11–40`:** request-bound repository resolves the organization from route slug, then conversation within that trusted organization. Existing localized 404s remain. Both load and action independently await `requireConversationPermission(organization.id, conversation.id, { statement: ['create'] })`. Neither consumes parent authorization flags nor browser-supplied IDs. The action awaits this before `request.formData()`, validation, mutation, success, invalidation, or logging. Thus denial wins even for malformed/empty form bodies; denied operations cannot reach mutation/log/live-update code. The new deferred-permission tests independently exercise both load and action ordering.
- **Preservation:** compared exact HEAD source bytes. Imports differ only by `RequestEvent`; load's language derivation/return is byte-identical; action's entire language/form/validation/mutation/invalidation/logging/return tail is byte-identical. Existing body trimming, English preference/first-filled fallback, configured translation extraction, 400 results and conditional eligibility invalidation remain intact.
- **`C/+layout.server.ts:54–118`:** exact reverse comparison proves only three insertions: `canCreateStatements` destructuring entry, corresponding precise `statement:create` query, and returned field. Position maps to the correct Promise result. `canModerate` remains independent; no discovery, navigation, role, or other capability changes.
- **`C/statements/+page.svelte:72–80`:** removing only the new conditional and its indentation yields the complete HEAD file byte-for-byte. Existing Add anchor, URL, label, focus treatment, moderation badge, filters, table geometry and status wording are unchanged. Standard Chromium tests freshly verify the authorized link and hidden link with create=false for both moderation outcomes; filters/table remain visible.
- **Real policy source, not role-label inference:** `src/lib/server/auth-permissions.ts` grants statement create to owner/admin, not moderator/viewer/participant. `organization-authorization.ts:103–170` excludes create from both conversation-grant allowlists and requires the matching conversation ID; organization permission checks use the requested organization. `repositories/request-organizations.ts` resolves current membership in that organization and restricts grant retrieval to its member and non-revoked grants. A same-conversation moderator grant still cannot satisfy create.
- **Existing final mutation boundary:** `repositories/organizations.ts:2789–2825` already awaits statement create authorization before validation/SQL, additionally requiring moderation for supplied translations. The new route check is earlier independent authorization and improved Add presentation, **not a fix for previously unauthorized persistence**. Conversation lookup scopes organization+slug and enforces readAll before summaries; repository permission forwarding preserves the precise trusted scope.

## Fresh independent normal tests

Executed sequentially through existing official private Corepack shims, cached pinned pnpm **11.21.0**, and existing Node **24.22.0**. Verified direct and nested pnpm version resolution. Command-specific allowlisted PATH includes the private pnpm shim directory, avoiding the historical spawn-pnpm ENOENT. Network downloading disabled; no installs/global changes or substitute launcher.

| Ordinary check | Fresh result |
| --- | --- |
| `pnpm exec vitest run --project=server` with the five explicit files below | exit 0; **5 files / 56 tests passed** |
| `pnpm exec vitest run --project=client C/statements/creation-permission.svelte.spec.ts` | exit 0; **1 file / 3 tests passed**, configured standard headless Chromium |
| Tracked `git diff --check` | exit 0 |

Server selection: new creation route 27, new layout 7, preserved Access 9, existing organization authorization 5, existing repository authorization 8. These are separate focused counts, not additions to any whole-suite total.

Test-quality limits: role labels in new route/layout tests describe mocked outcomes, not runtime role assignment or full-stack ACL coverage. Deferred authorization, trusted IDs, missing-resource/read failures, form/translation validation, logging/invalidation and presentation independence are covered. Denied empty/malformed-body precedence and absence of denied logging/invalidation are also proven by source ordering; no additional test files were introduced. Existing repository authorization specs do not specifically exercise `createAdminStatement`; its create-before-SQL property was independently source-reviewed.

The author's whole-suite **571 passed / 75 default skips**, typecheck, official i18n compile, formatting/lint and build results remain attributed to the author; not rerun or represented as fresh independent results. No full-suite/build repetition required for this verification.

## Localization and constraints

Read AGENTS, development, frontend conventions, access control, conversation administration, translation skill and i18n guidance. No new UI copy/catalog keys or content-translation ownership changes. Independently audited the **22 directly referenced existing production message keys** against all **six configured locales**: zero missing scoped keys and zero interpolation-placeholder mismatches. No 0022/role/fixture/DTO/message catalog changes.

Default DB opt-ins were absent from the clean test environment; candidate `.dev.vars`, `.env`, `.env.local`, `.env.test` and `.env.test.local` were absent. No SQL, runtime app server, auth/browser identity operation, workers, providers, role changes, database fixture operations, source fixes/formatting, staging, commit, push, or deployment. Chromium here is normal isolated component testing, not an authenticated candidate browser journey. Prior Root runtime results are not claimed as candidate evidence. Root source/index/HEAD/runtime/auth were not mutated; this assigned report is the only intentional Root write. No leases acquired; none retained; all focused commands completed.

Private captures are outside candidate at `/tmp/juno-verify05.lifMAh`, directory 0700 and capture files 0600 from creation. No raw private captures, credentials, identities, helper source, or error traces reproduced.

## Independent before/after SHA-256 manifest

All final hashes match the supplied author manifest; all eight remained unchanged across this review. `missing` means absent at HEAD, not an empty tracked file.

| C-relative path | HEAD preimage | Before = after |
| --- | --- | --- |
| `access/+page.server.ts` | missing | `582f454325af0c6dbabb0e58ca17788e777a7e8d85d0a7c31885a54a02e68a1c` |
| `access/page.server.spec.ts` | missing | `9e84c9dcc0d0e3da48a798737fb41912dc6e0dbf92229d8903def3abc1b75af1` |
| `+layout.server.ts` | `d2800344c8f99d7ad1fb5cb8ccc0310e0083a99df0b86265898a4d88da29afb6` | `bb370b00b99e7bdf73aaf20f176fd44f66f5629be6f53d5ecf3c8fdaa9223f71` |
| `statements/+page.svelte` | `a0165d9ade26e1ce0324f3b6806ed028dae8157907c86e87cce8735beea5326a` | `647c07344b315e500565d43bb569bf1475787625c04ccd521354043bc7e08eb4` |
| `statements/new/+page.server.ts` | `efd3101f5e3873fbd2f4d64e1c74b4a80118bfe1ab82f1a9cab54320579f527e` | `af24455d46f76b15d2056b1795298f49697aea87424fcd7b7a2387262d31f988` |
| `layout.server.spec.ts` | missing | `4cc6d27184cb67ca99cfc3e5c909d06231cb5c6291252dab5174fab892ff3071` |
| `statements/creation-permission.svelte.spec.ts` | missing | `17a4d3c0cf10e805c5b247bac4a54a30df814c9bf150738a66722f4a5e658748` |
| `statements/new/page.server.spec.ts` | missing | `4e190f50f448d1e259762f561b3639fba2e0d61c5604219496f1a672ae01b80c` |
