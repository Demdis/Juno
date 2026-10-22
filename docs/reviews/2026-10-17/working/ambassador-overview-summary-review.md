# Independent narrow review — ambassador overview summary

## Disposition

**No blocking findings in the bounded composition fix.** Recommend normal Root authenticated UI retest under the parent's separate runtime lease. This review does not mark the additional overview-count case PASS: acceptance 03's eight navigation/read cases passed, but the additional overview 0/list 1 inconsistency remains FAILED until actual retest.

## Documentation repair

The author's handoff was actually in Root `working/`, not the canonical review directory. Moved only that file, byte-for-byte, to `/Users/beowulf/code/demdis/juno/docs/reviews/2026-10-17/working/ambassador-overview-summary-fix.md`; destination was absent. SHA256 before/after: `d1daabfb59f81937f60441f30912f1767a3872ede142482656d8cd706e6eef33`.

Its claim that acceptance-03 was absent was incorrectly directory-qualified: `/Users/beowulf/code/demdis/juno/docs/reviews/2026-10-17/working/acceptance-03-role-aware-overview.md` exists and was read. Preserved handoff contents rather than rewriting historical claims. Other Root working reports untouched.

## Source review

- `src/lib/server/organization-workspace-overview.ts:18–60`: base `getOverview` authorizes first; organization scope returns identical object without discovery calls. Assigned scope forwards the same trusted ID to existing request-bound list and ambassador methods. Union deduplicates IDs, preferring generic-list metadata; explicitly projects only id/slug/title/status/updatedAt. Counts derive solely from this union, not organization totals. Base scope/members authorization is preserved. Current cards include only open/draft, newest first, ID tie-break, maximum eight.
- `src/routes/(org)/o/[organizationSlug]/admin/+page.server.ts:8–21`: context/helper substitution remains minimal; organization ID comes from parent-resolved context, not browser-selected scope/rows/permissions. Dates remain Date objects through helper and serialize through existing `toISOString()`. No new action path. HEAD diff also includes an organization-switch destination change outside the described fix; without a pre-fix snapshot, cannot independently attribute that pre-existing delta.
- Traced existing `repositories/organizations.ts:475,572`, `repositories/ambassadors.ts:282,847`, request context, and conversation-list load. Current authorization/SQL retain membership, grant, active-assignment and tenant boundaries; helper adds no SQL, eligibility rules, readAll grant, member directory, or detail authority.

## Actual checks and limits

Inspected test/helper imports before execution. Direct existing Node **24.22.0**, plain invocation of `src/lib/server/organization-workspace-overview.test.mjs`: **8 tests PASS / 0 FAIL / 0 skipped**. No `--test` child runner, new harness, spawn/fork, Vitest, config/SDK, browser, HTTP, auth, SQL, providers, credentials, full typecheck or application verification. Mock rejection tests establish propagation, not real authorization execution. Source and documentation writer ownership released; no matrix/source edits or commits.
