# Development auth-mail capture — independent narrow review

**Result: no blocking findings in the reviewed capture change. Source/pure-test review only; actual recipient-flow QA remains unverified.**

## Scope and findings

Read the source handoff, development/access-control guidance, current capture module, GET endpoint,
existing direct test file and its runtime imports, auth factory/callback wiring, and session-to-locals
assignment in `hooks.server.ts`. Inspected the scoped current `auth.ts` diff. That full worktree diff
also contains invitation/audit changes attributed by the handoff to earlier work; this review does
not certify those separate changes or claim the entire auth file is byte-equivalent to HEAD.
No application source was changed.

- **Production/disabled fallback:** the capture-owned selection is a lazy conditional guarded by
  static `$app/environment.dev` and exact existing `DEV_ROUTES_ENABLED === 'true'`. Its false branch
  is exactly `createAuthEmailService(env)`, preserving the original call and defaults. The original
  service remains statically imported, but its provider configuration is not read by selecting the
  local factory. Invalid local configuration rejects sends rather than falling through to that
  factory or an external sender.
- **Callback wiring:** all three local methods are present and return promises compatible with the
  existing verification, reset and optional organization invitation callbacks. Existing verification
  policy expressions remain intact. This is source compatibility, not a Better Auth runtime pass.
- **URL boundary:** configured base must be HTTP(S), userinfo-free and one of the three allowed
  loopback hostnames; captured capability URLs must also be HTTP(S), userinfo-free and match the
  canonical configured origin. Validation precedes store access/insertion. Rejection uses a constant
  error, not the submitted URL. This is an origin restriction, **not** client-IP/network isolation,
  DNS/proxy enforcement or a credential sandbox.
- **Inbox privacy:** GET independently checks activation and configured/request URL origin match,
  then requires an authenticated non-anonymous user with an email. The hook supplies `locals.user`
  from Better Auth session lookup; the endpoint selects only that email and the configured origin.
  Query recipient/ID inputs cannot change selection, and Root has no cross-recipient exception.
  All explicit responses use `private, no-store`; no CORS grant is added. Allowing an authenticated
  unverified non-anonymous QA account is intentional for the verification flow, not an auth bypass.
- **Memory/retention:** versioned global symbol shares records only within the same SSR global;
  input/output copy objects are defensive copies of string-valued fields. The store is globally
  bounded to 100 records with oldest-insertion eviction and lazy 30-minute expiry. Expired idle
  records can remain resident until another operation but are not returned. Send/read store work is
  synchronous with no internal await/interleaving window. No local sender network, file, DB or logging
  side effect was found. Cross-process/isolate sharing and actual producer/consumer SSR sharing are
  not established by this review.

## Independent execution

Inspected the complete test and its runtime imports before execution: narrowly mocked environment
and Kit helpers, pure template/development modules, no real Kit/Vite/SDK initialization. The original
provider service case supplies its own mock fetcher.

Executed directly, without `--test`, child/fork/spawn runner or package manager:

```sh
/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node src/lib/server/development-auth-email.test.mjs
```

**29 tests passed; 0 failed, cancelled or skipped; exit 0.** Includes rejection/isolation, TTL/capacity,
same-global reload, production/flag denial, lazy factory-expression spies and mocked provider cases.
The factory test executes an extracted expression, not `createAuth` or a real auth plugin lifecycle.

No server contact, browser/auth/CLI action, HTTP, SQL, secret/config read, email action, provider
request or source edit was performed. No additional harness was created. Full type/lint/build,
actual HMR/runtime behavior and end-to-end auth flows were not checked. These results are neither
actual local delivery evidence nor proof of real Resend delivery.

## Next authorized QA only

The existing sole browser/auth/CLI owner should privately preflight `/__dev/mail` as the intended
non-anonymous recipient, then verify an actual newly captured record from each authorized flow
and follow its canonical capability as that recipient. Confirm producer/consumer visibility in the
running SSR environment, own-inbox isolation and relevant acceptance/error paths. A 200/empty inbox
alone is not delivery proof. Keep capability URLs, credentials, response bodies and recipient data
out of public reports/log artifacts. This review grants no new E2E/SQL/client execution approval.

Canonical review writer ownership is released; no further edits are pending from this reviewer.
