# Access control

Juno uses Better Auth for authentication and role-based access control. Authorization is divided by
scope so platform, organization, and participant concerns do not leak into each other.

## Authorization scopes

| Scope        | Owner                        | Examples                                                                    |
| ------------ | ---------------------------- | --------------------------------------------------------------------------- |
| Platform     | Better Auth admin ACL        | Platform administration and organization-application permissions            |
| Organization | Better Auth organization ACL | Members, invitations, organization settings, and organization-admin actions |
| Participant  | Juno organization repository | Conversation access, participant identity, and voting operations            |

Do not introduce a second generic capability table. Product experiments and staged rollouts are not
ACL concerns and should use a separate feature system if Juno needs one later.

## Platform ACL

Platform permission statements and roles live in
[`src/lib/server/platform-permissions.ts`](../src/lib/server/platform-permissions.ts). Better Auth is
configured with them in [`src/lib/server/auth.ts`](../src/lib/server/auth.ts).

Current organization-application permissions are:

- `organizationApplication:create`
- `organizationApplication:review`
- `organizationApplication:approve`
- `organizationApplication:reject`

Every registered, non-anonymous account may submit organization requests. Both the `user` and
`platformAdmin` roles grant `create`; review, approval, and rejection remain platform-admin-only.
The legacy `organizationApplicant` role retains `create` for existing accounts, but is no longer
required or managed from `/admin/users`. Account routes independently reject anonymous identities.
The account sidebar links to the request list and highlights it for users without organizations.

Better Auth supports multiple comma-separated roles. Calls to `setRole` replace the complete role
set, so role-management code must preserve unrelated roles rather than overwriting them.

Check platform permissions on the server through Better Auth:

```ts
const result = await auth.api.userHasPermission({
	body: {
		userId,
		permissions: { organizationApplication: ['create'] }
	}
});

if (!result.success) {
	// deny the operation
}
```

Shared checks belong in a narrowly named server module, such as
[`src/lib/server/account-authorization.ts`](../src/lib/server/account-authorization.ts). Routes
should not parse role strings to make authorization decisions.

The [read-only Admin MCP](./admin-mcp.md) is a platform-administrator debugging surface, not an
organization-admin endpoint. It checks a resource-bound, read-only OAuth credential and the current
authorizing session and platform role, and uses bounded,
privacy-restricted platform inspection projections. Organization ownership alone never grants MCP
access. Future ordinary-user MCP tools must use the existing organization and participant boundaries,
not widen this platform inspection repository.

## Organization ACL

Organization permission statements and roles live in
[`src/lib/server/auth-permissions.ts`](../src/lib/server/auth-permissions.ts). Keep organization
roles (`owner`, `admin`, `moderator`, `viewer`, and `participant`) separate from platform roles.
Permissions are centrally versioned role bundles; role assignment is dynamic per organization
member. Better Auth's organization-defined dynamic access control remains disabled until the product
actually needs custom roles.

- `viewer` has read-only administration workspace access without participant identity data.
- `moderator` adds statement moderation, manual statement-translation editing, and participant identity read access.
- `admin` manages members, conversations, flow, moderation, reports, sources, ambassador invitations, and participant exports.
- `owner` adds ownership operations and access to durable internal organization events.
- `ambassadorAssignment:manage` is reserved for owners and admins. Active conversation ambassador assignments are not this permission; they only unlock that conversation's Ambassador overview through the ambassador repository.
- `participant` has participant-facing access and no organization-wide administration access.

Owners and admins may give an existing participant-only organization member a viewer or moderator
grant for one conversation. These grants live in the organization-owned
`conversation_access_grant` table; they are deliberately not generic Better Auth roles. A
conversation viewer can read that conversation's overview, statements, voting flow, activity, and
report without receiving participant identity data, mutation rights, or access to another
conversation. A conversation moderator additionally moderates statements and reads participant
identity data for that conversation only; neither grant can edit the conversation or access another
conversation. Access changes and revocations are recorded as permanent private organization events.
The interface calls a viewer grant a **read-only observer** and a moderator grant a **conversation
moderator**, so neither is confused with voting participants or organization-wide roles.

### Organization invitations

Organization membership starts only after the recipient accepts an invitation. Members with
`invitation:create` (owners and admins) invite by email from Members, choosing participant, viewer,
moderator, or admin; ownership is never granted by invitation. The flow uses the Better Auth
organization plugin:

- The invitation link is `/account/invitations/{id}`. Recipients who are signed out are sent to sign
  in or register and returned to it; the page then asks them to accept or decline explicitly.
- Only the invited email's signed-in account can see or answer an invitation; any other state shows
  a non-disclosing "unavailable" page.
- Invitations expire after Better Auth's default 48 hours. Resending a pending invitation renews the
  same link; resending an expired one issues a replacement. Admins can revoke pending invitations.
  Members shows pending, accepted, declined, and expired states.
- Email is sent only when Resend is configured. Development delivery never logs invitation links;
  share the copied link instead.
- Plugin endpoints that expose the organization's invitation directory require member-directory
  read and invitation-create permission. Create, accept, decline, resend, and revoke are recorded as
  control audit events.
- Accepting grants only the invited organization role. It does not create ambassador assignments or
  conversation grants; assign those separately once the person is a member.

An organization route must first resolve the URL slug to a trusted organization ID. Any protected
action must then verify current membership and the precise organization permission. Never infer
organization authority from a platform role, an active-organization preference, or a UI shell.

Administration routes create
[`createRequestOrganizationsRepository`](../src/lib/server/repositories/request-organizations.ts),
which binds the repository to the current authenticated request. Every protected repository method
checks its permission before reading or mutating data, and actor IDs are derived from that bound
identity rather than accepted from form or route input. Conversation-scoped reads call the same
central authorization object, which first checks the organization role and then falls back to an
active conversation-specific grant. Viewer grants never satisfy mutation permissions; moderator
grants satisfy only the scoped statement-moderation permissions. Page-level checks and hidden
controls improve navigation, but the repository check is the final security boundary.

## Enforcement rules

1. Enforce authorization in every server action, endpoint, and remote function.
2. Layout and UI checks only control presentation; they are not security boundaries.
3. Keep platform-admin, organization-admin, and participant repositories separate.
4. Use typed permission statements and shared server guards instead of scattered role-name checks.
5. Grant and revoke privileged access through the owning repository/API and write an audit event.
6. Default new permissions to denied and add positive and negative authorization tests.

## Adding access to a new operation

1. Identify whether the operation is platform-, organization-, or participant-scoped.
2. Add the permission to that scope's Better Auth access-control statements when it is role-based.
3. Add it only to the roles that require it; preserve default-deny behavior.
4. Add or update a shared server authorization helper.
5. Enforce the helper at the mutation or data-access boundary.
6. Hide unavailable UI as a usability improvement.
7. Add tests proving both allowed and denied behavior.
8. If administrators can change the access, expose the change only through the appropriate admin
   repository and audit it.
