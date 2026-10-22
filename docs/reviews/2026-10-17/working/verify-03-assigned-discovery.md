# Independent verification — bounded 03 assigned discovery/count slice

**VERIFIED — no blocking findings in this assigned slice.** This is not full 03, full 01, release approval, production acceptance, or permission to advance a release lease. The final resumed section and final manifest in `finish-03-assigned-discovery.md` supersede its historical stop.

## Independently executed checks

Candidate: `/var/folders/_7/px5lzgc975df7638q14ctdmw0000gn/T/juno-release-j87acj6_/candidate`.

Normal installed Vitest projects, without installation, private SDK, E2E, native runner, database opt-ins, or authenticated application/browser sessions:

| Check | Independent result |
| --- | --- |
| Direct official pnpm | 11.21.0; exit 0 |
| Nested `pnpm exec pnpm --version` | 11.21.0; exit 0 |
| Focused normal server project | **10 files / 133 tests passed**, exit 0 |
| Focused normal Chromium client project | **2 files / 21 tests passed**, exit 0 |
| All changed-path hashes, porcelain status, HEAD, index before/after | Identical |
| Final handoff manifest reconciliation, including untracked files | **31 of 31 paths and hashes match** |

The server selection was exactly:

- `src/lib/server/repositories/organizations-discovery.spec.ts`
- `src/lib/server/organization-workspace-overview.spec.ts`
- `src/routes/(org)/o/[organizationSlug]/admin/discovery.server.spec.ts`
- `src/lib/server/auth-permissions.spec.ts`
- `src/lib/server/organization-authorization.spec.ts`
- `src/lib/server/repositories/organizations-authorization.spec.ts`
- `src/lib/server/repositories/organizations-statement-metadata.spec.ts`
- `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/access/page.server.spec.ts`
- `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/layout.server.spec.ts`
- `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/new/page.server.spec.ts`

Chromium selection: `admin/discovery.svelte.spec.ts` and `admin/conversations/[conversationSlug]/statements/creation-permission.svelte.spec.ts`, under the same organization route prefix above. This independently reran **18 discovery cases, including six locale cases, and all three prior-05 cases**. Neither focused run skipped a case.

Execution used the existing official Corepack shim, Node 24.22 installation and specified existing Corepack cache, with network disabled and a benign explicit environment allowlist. No real database/provider/auth credentials were supplied. Candidate root actual dotenv/dev-vars files were rejected before execution. All CLI/helper stdout and stderr were redirected to owner-private captures created with umask 077 under a 0700 directory outside candidate: `/tmp/juno-verify03.3AL7Ue`. No raw captures are reproduced here.

## Source and test review

- **Overview repository:** independently compared complete saved prior-14 preimage and current file outside `getOverview`; they are identical. Existing metadata hunks, listing methods and transitions remain preserved. Reviewed actual central ACL and overview implementation: trusted organization bounds aggregate and recent reads; readAll chooses organization scope, otherwise granted IDs plus participation authorization apply. Empty grants compile to SQL false. Member-directory permission controls whether the private control-plane count query is issued; otherwise members are null.
- **Assignment repository:** complete saved preimage differs only by `asc` import and the new summary method. Actual existing current-membership helper is reused. Reviewed trusted organization/current member/active predicates and both conversation and source organization-and-ID joins. Projection is five conversation fields plus encoded relative restricted destination. Disabled sources intentionally remain discoverable; this does not confer generic conversation-detail permissions.
- **Composition:** base authorization completes before either independent discovery boundary starts. Organization scope returns base unchanged. Assigned scope performs generic-first ID deduplication, explicit five-field projection, status recount and stable newest-eight draft/open selection. Tests meaningfully exercise private-field dropping, overlap, ties, zero discovery and independent failures.
- **Routes/navigation:** actual overview and list loads use request-bound repositories and serialize dates. List removes assignments already present in generic results. Switch action validates the submitted organization ID against server-derived eligible Better Auth membership options, performs the existing active-organization operation, and redirects only to the selected server destination. Forged IDs and browser next/destination cannot supply authority. Existing conversation layout remains unchanged and redirects assignment-only generic links to the restricted Ambassador page.
- **Actual UI:** inspected overview, list, sidebar, typed fixtures and ordinary Sidebar.Provider wrapper. Fresh desktop Chromium covers member-card suppression, assigned versus owner controls, safe organization-prefixed links, scoped copy, search/status counts, deduplicated generic destinations and switch form inputs. Independently proved full sidebar differs only by overview presentation eligibility and its two uses. Members/Settings/Sources gates and legacy iframe icon/entry remain intact. No 02 helper or role-authority mutation was introduced.
- **Localization:** six configured locale catalogs each contain the same six messages plus schema, nonempty strings and no interpolation mismatch. Reviewed domain registration and actual Paraglide message consumption; six fresh Chromium cases use generated messages. Existing organization-admin catalogs are outside the changed manifest. No organization-authored content translation was added. No native-language review is claimed.
- **Approved prior-05 exception:** reviewed the fixture and independently compared its saved preimage after removing only the approved destination field and local whitespace/trailing-comma formatting. Other data, role inputs, assertions and three cases are unchanged. Its final hash matches the authorized manifest. The other eight protected paths match their recorded entry hashes. This necessary typed-fixture adaptation is not a production regression or grounds to loosen the DTO.

## Final preservation proof

Before and after focused execution:

- Branch: `finish/ticket-01-access-guard`.
- HEAD: `b865449219fe04c546650c62bf36c90fb40041e2`.
- Index SHA-256: `84c332a8f8208350d45d781e573ae3cf6165039435378dc67cc4f948a642d758`; staged diff empty.
- Status: **12 modified + 19 untracked = 31 paths**, unchanged.
- Every one of the 31 file SHA-256 values was captured before and after; both maps are identical and exactly equal the final 23-row slice manifest plus the eight unchanged protected rows in the author report. This includes untracked source/tests/catalogs that tracked git diff omits.
- Canonical complete path/hash map SHA-256: `175349b2ae499e080f3e99db86c88d6a4be203e53ad41710516e88489c05f8ec` (sorted-key, compact JSON).
- Raw NUL-delimited porcelain-status SHA-256: `2b8199f527deccf89a8fa9d429cc1a7f3889cb7cbd7156bf739c1889d2c15c11`.

Independent snapshots and boolean exactness proofs remain in the private evidence directory above. No candidate source was fixed, formatted, staged or committed. This report is the only intentional Root write. No new agents, application server, user/role/auth changes, saved browser state changes, provider/worker operations, database operations or deployment/release actions were performed.

## Remaining limits

SQL tests compile real Drizzle predicates with actual central ACL but return canned database rows: they do **not** execute PostgreSQL, prove join results, or demonstrate persisted revocation. Revoked/foreign/unassigned empty-result cases share a canned empty response; source predicates and AST assertions provide the filtering evidence. Route repositories are doubled. Desktop viewport selection appropriately exposes the ordinary sidebar; it neither tests nor modifies mobile drawer mechanics. Chromium is normal isolated component coverage, not a full authenticated candidate journey, production SSR locale detection, or comprehensive permission matrix. Historical Root runtime observations are not fresh candidate evidence. Whole-suite 659-pass, type/build/lint/format and official compile results remain author evidence, not independently rerun gates. No broader architectural or release acceptance is implied.
