# Admin MCP (read-only)

Juno serves a stateless Streamable HTTP MCP at **`/api/admin/mcp`**. It uses the official
MCP SDK and Better Auth's signed bearer-session support. No MCP database, OAuth client
registration, consent UI, shared admin key, or additional service is needed.

This is an operator integration for clients that support a custom Authorization header,
not an OAuth-discoverable public MCP. OAuth-only clients cannot connect to this version.

## Connect

1. Deploy the application changes through the normal release process (not done by this change).
   Use HTTPS, set `BETTER_AUTH_URL` to the real public URL, and keep development routes disabled.
2. Sign in as an existing **platform administrator**, not merely an organization owner/admin.
   Obtain the signed token from the sign-in response's **`set-auth-token` header**. The JSON
   `token` field is unsigned and is deliberately not accepted. Do not paste tokens, passwords,
   session cookies, or sign-in responses into chats, terminal output, screenshots, or Git.
3. Configure a remote Streamable HTTP server in the client's **private** settings:

```json
{
	"mcpServers": {
		"juno-admin": {
			"url": "https://YOUR-JUNO-HOST/api/admin/mcp",
			"headers": { "Authorization": "Bearer YOUR-SIGNED-SESSION-TOKEN" }
		}
	}
}
```

This is an illustrative shape; use the client's remote-server configuration format.
For Amp, add a remote MCP server in Settings and enter the header privately; do not add it
to the repository's `.mcp.json`. Prefer the client's credential store or secret-backed header.

For email/password accounts, this local Python snippet signs in with a hidden password prompt and
writes the illustrative config to a new owner-only file without displaying any credentials. Run it
on your own machine, not in a shared transcript. Move the config into your client's private settings
and delete the temporary file when no longer needed. It refuses redirects and non-HTTPS deployments
(except loopback development).

```python
import getpass, json, os, pathlib, urllib.parse, urllib.request

base = input("Juno URL: ").strip().rstrip("/")
url = urllib.parse.urlsplit(base)
assert url.scheme == "https" or (url.scheme == "http" and url.hostname in {"localhost", "127.0.0.1", "::1"})
assert not url.username and not url.password and not url.query and not url.fragment and url.path in {"", "/"}
email = input("Administrator email: ").strip()
password = getpass.getpass("Password: ")

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

request = urllib.request.Request(base + "/api/auth/sign-in/email",
    data=json.dumps({"email": email, "password": password, "rememberMe": False}).encode(),
    headers={"Content-Type": "application/json", "Origin": base})
with urllib.request.build_opener(NoRedirect).open(request, timeout=30) as response:
    token = response.headers.get("set-auth-token")
assert token, "Sign-in did not issue a signed session token"
path = pathlib.Path.home() / "juno-admin-mcp.private.json"
config = {"mcpServers": {"juno-admin": {"url": base + "/api/admin/mcp",
    "headers": {"Authorization": "Bearer " + token}}}}
with os.fdopen(os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "w") as file:
    json.dump(config, file)
print("Private config created. Import it into your MCP client's private settings.")
```

**The credential is a full Better Auth session, not a read-only API key.** The MCP surface is
read-only, but the same session can exercise the account's other permissions. Use a dedicated
session, only give it to a trusted client, and revoke it through Better Auth sign-out or session
revocation when finished. Expiry, revocation, bans, impersonation, and current platform role are
checked on each MCP request; MCP reads never extend the session lifetime. After expiry, sign in
again and replace the private header. A bad or revoked token returns 401; a non-platform-admin,
banned user, or impersonated session returns 403. Browser cookies alone are never accepted.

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
and conversation IDs are resolved server-side from slugs; there is no free-form SQL or write tool.
Queries execute in database read-only transactions with a five-second per-statement timeout.
Conversation diagnostics use a repeatable-read snapshot so publication and current counts cannot
mix midway through a response. Requests are limited to 16 KiB, batches are rejected, responses are
not cached, and database errors return a fixed code rather than SQL or connection details.

### Reconciling voter discrepancies

- `current.valid_voters` counts distinct vote participant IDs with at least one **currently valid**
  vote, including skips. Invalidated votes remain in `ledger_votes` but not `valid_votes`.
- `canonicalPublication` follows only `conversation_analysis_publication.active_result_id`, not the
  newest job/result and not an exploratory or saved-report result. Its counts describe a frozen
  input. Compare its `analysis_input_version` and `source_vote_version` to the conversation's
  current versions, then inspect request state and recent job purpose/status/timestamps.
- `firstTouch` groups current valid voters **and** all members of that same canonical result by
  nullable first-entry source. `published_members` includes people who no longer have a valid vote;
  `currently_clustered_voters` is the intersection, not a synonym. A null source with
  `has_first_touch: true` is an unattributed first entry; `false` means no attribution row. Do not
  silently assign either group to a named source. Voter counts use distinct vote participant IDs
  like the conversation overview, not the merge-resolved identities used by some source/cohort reads.
- A source's current voters can outnumber its currently clustered voters. Publication populations
  can also lag current voters because of freshness or sparse-input filtering. These numbers alone
  do not establish a bug. First-touch attribution is not the broader provenance union used to
  select source-filtered analysis cohorts. Saved reports have separate publications and cohorts.

The reported 19/14 and demdis.sk 10/9 screenshots cannot be reconciled until their actual
conversation is identified. This MCP supplies the canonical inspection path; it does not guess
which conversation or diagnosis those screenshots imply.

## Upgrade and verification

Better Auth and its CLI are pinned together at **1.7.12** (previously 1.6.27); the MCP SDK is pinned
at **1.32.1**, compatible with existing Streamable HTTP clients. Juno uses email/password, anonymous,
admin and organization plugins, without teams, SSO, OAuth-provider or MCP-provider tables. The
1.7.12 generated schema has the same required fields as Juno's existing custom epoch-millisecond
schema. Do not replace its custom timestamp columns with generator defaults. No schema migration
or new deployment secret is required for this integration. Before a deployed upgrade, check for
duplicate `(provider_id, account_id)` pairs as required by the
[Better Auth upgrade guide](https://www.better-auth.com/docs/guides/1-7-upgrade-guide).

Run `pnpm check`, `pnpm test`, and the existing verification workflow. The API E2E coverage in
`tests/e2e/admin-mcp.e2e.ts` uses genuine Better Auth sessions and the SDK client; it does not require
an interactive browser login or stored production credentials.

Deployment targets Juno's Node/Compose runtime. Verification against the production Node build and
real PostgreSQL passed all six MCP/auth E2E tests, including SDK discovery and inspection calls,
canonical-versus-current voter counts, nullable attribution, and authorization/privacy checks.
An additional email/password sign-in check verified signed bearer issuance and sign-out revocation.
