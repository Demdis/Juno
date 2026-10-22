# Proposed release candidate manifest — 2026-10-17

## Decision: package settings fix 15 first

**A small candidate is statically plausible: BASE plus the eight files below, not the entire shared worktree.** Recommend this bounded staging candidate to deliver an accepted fix quickly without waiting for 23. This is a proposed manifest, not an assembled or verified release. No hunks were selected/applied and no runtime, checks, build, provider, deployment, or database operation occurred.

Confirmed current HEAD equals BASE: `15daacbb5e973af9bec81a4814aba90e7c93c474`. Existing work remains untouched. Nine functional acceptances are coordinator-supplied: 01, 03, 04, 05, 13, 14, 15, 19, 22. These are not nine independently packaged releases.

## Exact eight-file candidate

Paths relative to `/Users/beowulf/code/demdis/juno/`:

1. `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/+page.svelte`
2. `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/settings-repeat-save.svelte.spec.ts` — currently untracked.
3. `messages/conversation/admin-settings/cs.json`
4. `messages/conversation/admin-settings/en.json`
5. `messages/conversation/admin-settings/hu.json`
6. `messages/conversation/admin-settings/pl.json`
7. `messages/conversation/admin-settings/sk.json`
8. `messages/conversation/admin-settings/uk.json`

**Dependency rationale:** the page adds pending-state locking, canonical reconciliation, failure retention, focus preservation, and success feedback. Its newly imported modules are `@sveltejs/kit` and `svelte-sonner`; both exist in BASE, including Sonner in devDependencies. BASE already mounts the root Toaster. Other component imports already exist in the BASE page. The settings `+page.server.ts` is unchanged against BASE; the candidate does not require current detail-13, overview-19, repository, schema, worker, package, or lockfile changes. All six message files add the same four settings feedback keys. Slovak also changes four existing values: review those editorial changes when approving whole-file inclusion.

The test imports the page, existing voting-button utilities, Paraglide, and the existing Vitest browser stack. It mocks form enhancement; passing it alone would not prove real navigation or save persistence. No new test runner is proposed.

**Deliberately excluded:** all other modified/untracked application files, migration 0022, generated Paraglide output, isolated-E2E tooling changes, and analysis/report/embed expansion. BASE migration history stays intact. Do not copy the current directory wholesale into a release build.

## Why not label a security bundle independent yet?

01 now uses untracked `src/lib/server/account-organization-discovery.ts` from `src/routes/(account)/account/+page.server.ts`; discovery traverses request authorization, conversation grants, and ambassador summaries. BASE already has `organization-authorization.ts`, `repositories/request-organizations.ts`, `hasConversationPermission`, and `listGrantedConversationIds`, but not that discovery helper or `organization-workspace-overview.ts`.

The current `src/lib/server/repositories/organizations.ts` mixes scoped overview changes with member visibility and participant-data authorization changes; the conversation `+layout.server.ts` also changes participant-data permissions. Therefore copying that repository for a supposed isolated entry guard would import 13/19-adjacent behavior. A security/permission bundle needs its own dependency review; do not guess independence or promise all accepted tickets at once.

22's retirement is accepted with editorial qualifications, not a reason to delay 15. Its organization embed route returns redirect/410 and consumes new distribution messages. Pairing it with the broader distribution/legacy behavior deserves separate packaging review. 21 still has no implemented My report entry, live preview, or publication; 23 remains pending.

## Migration discrepancy resolved at source

Current public artifact: `drizzle/organization/0022_tired_rocket_raccoon.sql`, SHA-256:

`7d0edacf41da176edbf1d2cc4c685bb3b86681594f6da54eb33f3364da7dec12`

It exactly matches the supplied local schemaReady hash. SQL and `drizzle/organization/meta/0022_snapshot.json` are untracked; modified `drizzle/organization/meta/_journal.json` has 23 entries, ending index 22/tag 0022. BASE has 22 entries ending 0021. Thus the prior tracked-only inventory was incomplete, not proof of a missing migration. No ledger was read; local application remains supplied evidence and deployed state is **unknown**.

0022 combines aggregate card output, report columns, embed authorization/constraints, actor-scoped analysis concurrency, and event constraints. A larger candidate must integrate SQL, snapshot, journal, matching schemas/repositories and worker contracts together; ownership is not currently known. Do not regenerate it. Even the BASE-derived small candidate requires an authorized later deployed-schema compatibility check before rollout: image rollback does not roll back migrations.

## Shortest next approval and checks

Approve **packaging these eight files onto BASE**, an owner-integrated clean candidate, and a bounded verification/release window. This is not authorization to commit or deploy. Preserve the shared worktree; its owners choose integration mechanics.

On that exact candidate, with separate execution permission and existing tooling:

```sh
pnpm i18n:compile
pnpm check
pnpm test --project client 'src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/settings-repeat-save.svelte.spec.ts'
pnpm build:node
```

Then the existing publisher's default checks must pass without bypasses. Obtain approval for one bounded real repeated-save/failure/focus smoke under the designated runtime owner; no new isolated-E2E runner is authorized here. Confirm deployed-schema compatibility and recovery readiness privately.

After explicit staging deployment approval, use the existing `./deploy.py release-version <unused-semver>` path to Coolify staging, then its deployed security/auth smoke checklist. Production remains separately authorized and gated. **Next decision: approve this settings-only packaging scope rather than another broad QA pass.** No leases acquired or retained.
