# Admin MCP (read-only)

Juno serves a stateless Streamable HTTP MCP at **`/api/admin/mcp`**. The official MCP SDK
owns the inspection transport; Better Auth's supported MCP/OAuth 2.1 provider owns browser
authorization, client registration, PKCE and credentials. No separate authorization service
or shared administrator key is needed. Deployment targets Node/Compose.

## Connect

1. Add a remote Streamable HTTP MCP server in your client's settings, using the URL:
   `https://YOUR-JUNO-HOST/api/admin/mcp`. Do not configure an Authorization header.
2. Choose the client's connect/authorize action. It discovers Juno's authorization server and
   opens Juno in your browser. Sign in if needed as an existing **platform administrator**;
   organization ownership or administration alone is insufficient.
3. Review the dedicated **Authorize debugging access?** page. It shows the self-reported client
   name, client ID, registered return address, requested permissions, lifetime and privacy limits.
   Only approve a client whose connection you initiated. The client name is not a verified identity.
4. Choose **Approve access** to return to the validated client callback. The client exchanges
   the one-time code using its PKCE verifier, stores credentials privately and manages renewal.
   **Deny** returns `access_denied` with the original state and creates no credentials.

An illustrative configuration (use your client's own remote-server format):

```json
{
	"mcpServers": {
		"juno-admin": {
			"url": "https://YOUR-JUNO-HOST/api/admin/mcp"
		}
	}
}
```

For Amp, add the URL in Settings → remote MCP servers and complete browser authorization.
Keep credentials in the client's credential store, never in Git or chat. Remove any old manual
session-token header and revoke that old Juno session. Full browser sessions are no longer accepted
as MCP credentials, and MCP tokens cannot authenticate Juno account/admin APIs.

## Credentials and discovery

- `admin:inspect` grants only the existing bounded, read-only `juno_inspect` surface.
  Optional `offline_access` permits rotating refresh credentials, not additional data or writes.
- Opaque access tokens expire after **15 minutes**; refresh tokens after **seven days**. Authorization
  codes and signed consent requests expire after **five minutes**. Access and refresh tokens are hashed
  at rest; confidential-client secrets use the provider's encrypted storage.
- Every inspection performs local provider introspection, checks audience, issuer, required scope,
  active authorizing session and current platform-admin role, bans and impersonation. MCP does not
  extend the browser session. Session deletion cascades to delegated credentials. Client disabling,
  token revocation and expiry take effect without waiting for a JWT cache.
- Revoke through the client's OAuth revocation/disconnect control or sign out/revoke the authorizing
  Juno session. Merely deleting a local client configuration may not call revocation: sign out if in
  doubt. Deleting consent prevents future silent approvals but does not itself revoke existing tokens.
- The provider enforces S256 PKCE, one-use codes, refresh rotation/replay detection and registered
  redirect matching (native loopback ports follow RFC 8252). Consent also requires the current
  session binding, a short-lived HttpOnly SameSite cookie and Juno's same-origin form submission.
  Raw provider consent submission is disabled; the server calls its API after these checks.
- RFC 9728 metadata is served at `/.well-known/oauth-protected-resource/api/admin/mcp` (also the
  root fallback); the 401 challenge recommends inspection plus renewable credentials. Only
  `admin:inspect` is required to query MCP. RFC 8414 authorization-server
  metadata is served at `/.well-known/oauth-authorization-server/api/auth` and the provider's
  `/api/auth/.well-known/oauth-authorization-server` alias.
- Open RFC 7591 registration is enabled for interoperability with existing MCP clients. Registration
  alone grants no access. Better Auth validates callbacks, disallows client-controlled trusted flags,
  rate-limits registration in production, and permits only authorization-code/refresh grants. Client
  management and resource administration APIs are disabled by Juno policy. Omitted application type
  is safely inferred for older native clients. No client metadata URLs or logos are fetched by Juno's
  consent UI. CIMD is not enabled; URL-only connection requires a DCR-capable client.

A missing/invalid/expired/revoked credential returns 401 with discovery metadata; the provider also
invalidates credentials when the authorizing user loses platform-admin access or is banned.
Insufficient scope or an impersonated authorizing session returns 403. Non-platform-admin browser
authorization is forbidden (403). Browser cookies alone never authorize MCP. A client must preserve
and verify OAuth state and issuer at its callback.

## Use `juno_inspect`

Start with these tool arguments (no credentials belong in tool arguments):

```json
{ "resource": "organizations" }
```

```json
{ "resource": "conversations", "organizationSlug": "demdis" }
```

Once the affected conversation slug is known:

```json
{ "resource": "diagnostics", "organizationSlug": "demdis", "conversationSlug": "ACTUAL-SLUG" }
```

| Resource        | Required scope    | Output                                                                                                                                    |
| --------------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `organizations` | none              | IDs, slugs, bounded names, creation dates; optional exact `organizationSlug`                                                              |
| `users`         | none              | IDs, platform role, anonymous/ban/verification status, creation dates; optional exact `userId`                                            |
| `members`       | organization slug | Membership IDs, user IDs, roles, creation dates; optional `userId`                                                                        |
| `conversations` | organization slug | IDs, slugs, bounded titles, lifecycle and current input/vote versions; optional exact conversation slug                                   |
| `sources`       | organization slug | Source IDs, slugs, bounded names and active/disabled status                                                                               |
| `ambassadors`   | both slugs        | Assignment IDs, member/source IDs, active/revoked state and timestamps; no invitation secrets                                             |
| `clusters`      | both slugs        | Active **canonical** result and cluster IDs, population counts and publication time                                                       |
| `votes`         | both slugs        | Per-statement ledger, valid and invalidated counts; no individual answers or participant IDs                                              |
| `diagnostics`   | both slugs        | Current vote/voter totals, canonical publication counts/cutoffs, first-touch source/cluster totals, scheduling state and five latest jobs |

List pages default to 50 rows, maximum 100. Supply `offset` and follow `nextOffset`; an exact full
last page can yield one final empty page. Offset is capped at 10,000; narrow by slug or user ID
instead of exporting a directory. Diagnostic `firstTouch` uses the same pagination. Organization
and conversation IDs are resolved server-side from slugs; there is no free-form SQL, and the only writes are the feedback triage tools below.
Queries execute in database read-only transactions with a five-second per-statement timeout.
Conversation diagnostics use a repeatable-read snapshot so publication and current counts cannot
mix midway through a response. Requests are limited to 16 KiB, batches are rejected, responses are
not cached, and database errors return a fixed code rather than SQL or connection details.

### Reconciling voter discrepancies

- `current.valid_voters` counts canonical participants with at least one **currently valid**
  vote, including skips, after resolving full merge chains. Invalidated votes remain in
  `ledger_votes` but not `valid_votes`.
- `canonicalPublication` follows only `conversation_analysis_publication.active_result_id`, not the
  newest job/result and not an exploratory or saved-report result. Its counts describe a frozen
  input. Compare its `analysis_input_version` and `source_vote_version` to the conversation's
  current versions, then inspect request state and recent job purpose/status/timestamps.
- `firstTouch` groups current valid voters **and** all members of that same canonical result by
  nullable first-entry source. `published_members` includes people who no longer have a valid vote;
  `currently_clustered_voters` is the intersection, not a synonym. A null source with
  `has_first_touch: true` is an unattributed first entry; `false` means no attribution row. Do not
  silently assign either group to a named source. Administration and diagnostics share the same
  canonical participant and first-touch projection: the surviving account's attribution wins,
  including an explicit null source; aliases only fill a missing attribution. Frozen publication
  member counts are preserved even if identities merge after publication.
- A source's current voters can outnumber its currently clustered voters. Publication populations
  can also lag current voters because of freshness or sparse-input filtering. These numbers alone
  do not establish a bug. First-touch attribution is not the broader provenance union used to
  select source-filtered analysis cohorts. Saved reports have separate publications and cohorts.

The reported 19/14 and demdis.sk 10/9 screenshots cannot be reconciled until their actual
conversation is identified. This MCP supplies the canonical inspection path; it does not guess
which conversation or diagnosis those screenshots imply.

## Use the feedback tools

Access to [testing-phase feedback](./testing-feedback.md):

```json
{ "action": "list", "status": "open", "limit": 30, "offset": 0 }
```

```json
{ "action": "get", "feedbackId": "FEEDBACK-UUID" }
```

`juno_feedback` is read-only. `list` returns newest-first rows with IDs, user IDs, author names,
page paths, 300-character excerpts, status, screenshot counts and `nextOffset`; `status`
(`open`, `done` or `rejected`) is optional. `get` returns the full text, page path, pointed-at
element, browser context, status and who last changed it, internal comments, plus `adminUrl` and `screenshotUrls`.
Those URLs open in a browser signed in as a platform administrator; the tool does not embed image
bytes. Email addresses are omitted. Feedback text is untrusted user data.

The Admin MCP's only writes are these feedback triage tools:

| Tool                           | Arguments                 | Effect                                                    |
| ------------------------------ | ------------------------- | --------------------------------------------------------- |
| `juno_feedback_set_status`     | `feedbackId`, `status`    | Sets `open`, `done` or `rejected` and stamps who and when |
| `juno_feedback_add_comment`    | `feedbackId`, `body`      | Adds an internal comment (1–4,000 characters)             |
| `juno_feedback_delete_comment` | `feedbackId`, `commentId` | Deletes one comment; the audit event keeps its text       |

Each records the authorizing administrator as the actor and appends a
`platform.feedback.*` control audit event. Comments are visible only to platform administrators,
never to the person who sent the feedback. The tools use the same `admin:inspect` credentials and
live platform-admin check as inspection.

## Upgrade and verification

Better Auth, its CLI and `@better-auth/mcp` / `@better-auth/oauth-provider` are pinned at **1.7.12**;
the MCP SDK remains **1.32.1**. The additive control migration `0001_huge_gargoyle.sql` adds provider
clients, resource links, consent, tokens and assertion replay storage. Existing auth timestamps
remain epoch milliseconds. New token session foreign keys deliberately cascade on deletion instead
of detaching credentials. Apply the migration through the normal reviewed release procedure before
starting this version. No new deployment secret is required.

Set `BETTER_AUTH_URL` to the canonical public HTTPS origin (required), retain a stable
`BETTER_AUTH_SECRET`, keep development routes disabled, and configure Node's `ORIGIN` consistently
for same-origin form protection. The server hook retains SvelteKit's same-origin form policy except
for the exact OAuth token, revocation and introspection endpoints, whose protocol credentials are
validated by Better Auth. SvelteKit independently protects remote-function requests.
Proxy the auth, discovery and MCP paths without rewriting their
public origins or caching credentials. Publishing this change does not authorize deployment.

Run `pnpm check`, `pnpm test`, and the existing verification workflow. For production-shaped
OAuth/MCP and existing authentication checks with local PostgreSQL:

```sh
pnpm db:migrate:local
JUNO_E2E_RUNTIME=node pnpm exec playwright test admin-mcp auth.e2e.ts
```

`admin-mcp-oauth.e2e.ts` starts from the MCP URL with the real SDK's OAuth provider, signs in through
the browser, approves consent, checks the callback, then exchanges credentials and queries the actual
inspection repository. It also exercises denial and credential-security boundaries. The existing
inspection fixtures continue checking canonical-versus-current counts, nullable attribution, bounds
and privacy. These tests use only disposable local accounts and data, never production credentials.
