# Independent verification — bounded Account organization entry

**VERIFIED: no blocking finding in this bounded slice.** This is not automatic ticket 01 closure, release approval, production acceptance, or authorization to advance another ticket.

## Reviewed scope

Read the complete `finish-01-account-discovery.md`, development, frontend, access-control, conversation-administration and i18n guidance, and the translate skill. Reviewed actual candidate helper, Account load and complete page, all three new test files (including untracked files), request-bound context, permanent-account guard, central authorization, existing ACL/role/discovery tests, destination conversation-list load, configured locales and all six Account catalogs.

- Helper independently guards before Auth API or context work; authenticated `listOrganizations` receives the original request headers. API memberships define the organization set. Empty memberships return before context construction. Current request-bound workspace permission wins over grants, which win over membership-bound assignment discovery; redundant lookups are skipped. Pure membership produces no destination. Projection is exactly id/name/destination, name-sorted; both slug interpolations are encoded. Boundary failures propagate rather than masquerading as empty results. No platform-role, active-preference, browser-ID or generic assignment-derived detail authority was introduced.
- Account load retains its own permanent guard, standard bindings and participant-history repository. History uses the canonical guarded user; both independent reads start before either completes. No route-owned SQL or new mutation.
- Page renders membership independently of voting history, between profile and history. Only server-provided destinations become links; ordinary members retain name and explanatory text without an administration link. Profile/settings, history links/statuses and permission-controlled application actions remain. No new effect, invitation/role UI or sidebar behavior.
- Full-file comparisons independently confirm both route files equal approved Root; helper equals approved Root with only the two authorized encoding substitutions.

## Independently executed checks

Ordinary installed Vitest projects, unchanged configuration; no installs or private harnesses.

| Check | Exit | Independent result |
| --- | ---: | --- |
| Direct `pnpm --version` | 0 | 11.21.0 |
| Nested `pnpm exec pnpm --version` | 0 | 11.21.0 |
| Nested Node version | 0 | v24.22.0 |
| Focused server, five specified files | 0 | **5 files / 57 tests passed** |
| Account normal Chromium spec | 0 | **1 file / 12 tests passed** |

Server run includes the new helper (19) and Account load (7), plus `organization-authorization.spec.ts`, `auth-permissions.spec.ts`, and `repositories/organizations-discovery.spec.ts`. Chromium includes six locale cases. Tests meaningfully cover independent guards, empty fast path, each destination outcome, short-circuits, explicit projection, hostile slugs, failure propagation, current-user history/no-vote memberships, concurrent starts, absence of unauthorized UI links and preservation of existing controls.

Role-labelled helper cases repeat mocked service outcomes, not actual role-policy integration. Existing central ACL and repository tests separately ground those boundaries. Drizzle AST assertions and canned rows are not PostgreSQL execution or persisted revocation proof. The concurrency case holds history pending and proves discovery starts; it does not model every scheduling/failure interleaving.

Author-reported whole suite 697 passed / 75 default skips, types 0 errors / 4 baseline warnings, compile, lint/format/whitespace and Node build were not independently rerun. Existing historical failures and the author's two corrected test-only type issues remain historical evidence; focused passes do not erase them.

## Localization audit

Read the translate skill without changing source or generated Paraglide files. Configured locales remain en/cs/sk/pl/hu/uk. Independent static assertions confirm **13 added keys per locale**, identical Account keysets and interpolation parity, retention of every HEAD Account key/value, and exact approved Root values for all additions. Existing Account domain owns page chrome; title, headings, descriptions, links, member text and action accessibility copy use messages. Organization names remain authored data. No new hardcoded platform-copy exception found. All six ordinary Chromium locale cases passed using real compiled messages. Native-language review, production SSR locale negotiation and an authenticated locale journey are not claimed.

## Before/after integrity

Captured before and after tests, compared byte-for-byte and against the complete final manifest:

- Exact changed-path set: **43**, **20 modified / 23 untracked**. Every SHA-256 matches the finish report before and after. All prior 31 paths remain preserved; the 12 Account paths match their final hashes.
- HEAD remains `b865449219fe04c546650c62bf36c90fb40041e2`; branch remains `finish/ticket-01-access-guard`.
- Index SHA-256 remains `84c332a8f8208350d45d781e573ae3cf6165039435378dc67cc4f948a642d758`; staged diff empty.
- Before/after porcelain status SHA-256: `a34e4711308dfe4246893239631cf9ce4fbb0fbba7750b91ad50b58ad56c15b5`.
- All eight Account route/catalog HEAD preimage hashes match the report. Settings' reported preimage is the preserved slice-entry version, not production HEAD: it already belongs to the prior 31-path slice. Its entry/final hash matches. An initial extra verification assertion incorrectly treated that settings preimage as HEAD and failed; the baseline distinction was checked without changing candidate files.

## Execution safety and limits

All CLI/subprocess stdout and stderr were redirected privately before execution. Evidence is outside candidate at `/tmp/juno01-independent`, directory mode 0700 and captures mode 0600 from creation under umask 077. Tests used the supplied official shim, Node and offline Corepack cache with a benign allowlisted environment, no DB/provider/auth/opt-in flags. Preflight confirmed actual candidate `.env*` and `.dev.vars` absent (examples excluded). No raw captures or private state are reproduced here.

Only intentional Root write is this report. No source fix, formatting, staging, commit, push, deployment, branch change, package metadata/dependency change, app server, SQL/DB/seed activity, provider/queue operation, authenticated browser operation or additional agent. Shared runtime and saved auth/browser state were not used or altered. Existing production 0.1.20 remains outside this verification's changes. Component Chromium is not deployed or authenticated full-stack acceptance; actual membership/revocation lifecycle and database execution remain unverified here.
