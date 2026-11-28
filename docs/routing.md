# Routing and application context

**Status:** Initial decision
**Last updated:** 2026-08-14

This document records Juno's initial SvelteKit route groups, URL structure, and context ownership.
Route groups represent genuinely different layouts or authentication boundaries; they do not appear
in public URLs.

## Route structure

```text
src/routes/
├── (public)/
│   ├── +layout.svelte
│   ├── +page.svelte                              /
│   ├── about/                                    /about
│   └── organizations/                            /organizations
│
├── (auth)/
│   ├── +layout.svelte
│   └── auth/
│       ├── sign-in/                              /auth/sign-in
│       ├── sign-up/                              /auth/sign-up
│       ├── forgot-password/                      /auth/forgot-password
│       ├── reset-password/                       /auth/reset-password
│       └── verify-email/                         /auth/verify-email
│
├── (account)/
│   ├── +layout.server.ts
│   ├── +layout.svelte
│   └── account/
│       ├── +page.svelte                          /account
│       ├── organizations/new/                    /account/organizations/new
│       └── organization-applications/            /account/organization-applications
│
├── (org)/
│   └── o/[organizationSlug]/
│       ├── +layout.server.ts
│       ├── +layout.svelte
│       ├── +page.svelte                          /o/acme
│       │
│       ├── (voting)/
│       │   └── c/[conversationSlug]/
│       │       ├── +layout.server.ts
│       │       ├── +layout.svelte
│       │       ├── +page.svelte                  /o/acme/c/budget
│       │       └── results/                      /o/acme/c/budget/results
│       │
│       └── admin/
│           ├── +layout.server.ts
│           ├── +layout.svelte
│           ├── +page.svelte                      /o/acme/admin
│           ├── conversations/                    /o/acme/admin/conversations
│           ├── members/                          /o/acme/admin/members
│           ├── analysis/                         /o/acme/admin/analysis
│           │   ├── new/                          /o/acme/admin/analysis/new
│           │   ├── runs/[runId]/                 /o/acme/admin/analysis/runs/run_123
│           │   └── [analysisId]/                 /o/acme/admin/analysis/analysis_123
│           └── settings/                         /o/acme/admin/settings
│
└── (platform)/
    ├── +layout.server.ts
    ├── +layout.svelte
    └── admin/
        ├── +page.svelte                          /admin
        ├── applications/                         /admin/applications
        ├── organizations/                        /admin/organizations
        └── users/                                /admin/users
```

Organization administration uses the real URL segment `/o/{organizationSlug}/admin`; it is not an
`(admin)` route group. Global platform administration uses `/admin`. The different prefixes keep
organization authority and platform authority unambiguous. Conversation-management subroutes and
behavior are specified in [conversation-administration.md](./conversation-administration.md).
Dynamic draft and saved cohort-analysis routes are organization-administration surfaces specified in
[cohort-analysis.md](./cohort-analysis.md). Canonical analysis views and managed report-variant routes
are specified in [conversation-reports.md](./conversation-reports.md). Report variants initially read
the canonical publication and do not own analysis job management.

Organization registration belongs to `(account)`, not `(auth)`: account registration authenticates
a user, while organization registration is a separate application submitted by an authenticated,
permanent account.

## Server context boundaries

The root server hook creates Better Auth and loads the optional global user and session. More
specific context belongs to the narrowest applicable layout:

- `(account)/+layout.server.ts` requires a permanent authenticated user.
- `(org)/o/[organizationSlug]/+layout.server.ts` resolves the slug to a trusted organization ID and
  returns safe organization context. It does not require membership because an organization and its
  conversations may be public.
- `(voting)/+layout.server.ts` resolves the conversation within the trusted organization and checks
  that conversation's public, authenticated, or private access policy.
- `admin/+layout.server.ts` under an organization requires current membership and the necessary
  organization ACL permissions.
- `(platform)/+layout.server.ts` requires the global `platformAdmin` role.

The organization layout should return a minimal context suitable for Svelte context, such as:

```ts
{
	organization: {
		(id, name, slug);
	}
}
```

The organization-admin layout extends it with trusted membership context:

```ts
{
	membership: { id, role },
	permissions
}
```

Layouts provide navigation and rendering context, but they are not the sole authorization layer.
Follow [access-control.md](./access-control.md) for ACL ownership and extension rules. Actions, remote
functions, and `+server.ts` handlers must call shared server guards such as
`requireAuthenticatedUser`, `requireOrganizationContext`, and `requirePlatformAdmin`. They must not
assume that a parent layout executed first.

## Active organization

A global user can belong to multiple organizations. Better Auth's
`session.activeOrganizationId` stores the user's current organization-management preference:

- `/my-organizations` is the organization switcher.
- Explicitly selecting an organization updates `activeOrganizationId`.
- An organization entry route may redirect to the active organization.
- When the user has exactly one valid membership, it may be selected automatically.
- If the active membership no longer exists, clear the preference and show the switcher.

The active organization is a navigation convenience, never authorization evidence. Every request
under `/o/[organizationSlug]` resolves the slug and validates any required current membership.
Opening a voting link does not silently change the active organization-management preference.

## Organization-scoped participants

Users are global, but memberships and participants are organization-scoped. The same user can have
different roles and voting identities in different organizations:

```text
global user
├── organization A membership ── organization A participant ── organization A votes
└── organization B membership ── organization B participant ── organization B votes
```

For an authenticated or anonymous user, voting resolves identity in this order:

1. Resolve `organizationSlug` to the trusted organization ID.
2. Find or lazily create the user's membership in that organization with no administrative
   privileges.
3. Find or lazily create the participant by `(organizationId, membershipId)`.
4. Use that participant for every conversation in the organization.

Participants are never shared across organizations. This preserves one identity across
conversations within an organization while preventing role, vote, merge, or participant-data
leakage across organization boundaries.
