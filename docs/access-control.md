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

The `organizationApplicant` role grants only `create`. It is default-deny and can be granted or
revoked by a platform administrator from `/admin/users`. These changes go through Better Auth's
`setRole` API and are recorded in the control audit log.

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

## Organization ACL

Organization permission statements and roles live in
[`src/lib/server/auth-permissions.ts`](../src/lib/server/auth-permissions.ts). Keep organization
roles (`owner`, `admin`, `editor`, `analyst`, and `participant`) separate from platform roles.

An organization route must first resolve the URL slug to a trusted organization ID. Any protected
action must then verify current membership and the required organization permission. Never infer
organization authority from a platform role, an active-organization preference, or a UI shell.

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
