# Development auth-mail capture — source handoff

Status: ready for independent source review. **No actual runtime or recipient-flow PASS is claimed.**
Local capture is not evidence of real Resend delivery. QA02 must exercise actual invitation,
signup, verification, and acceptance behavior in the next phase; QA03 normal-role work is untouched.

## Changed files and precise scope

- `src/lib/server/auth.ts`: import the local service/predicate; replace only the existing email
  factory expression with a lazy conditional:
  ```ts
  const email = developmentAuthEmailEnabled(env)
    ? createDevelopmentAuthEmailService(env)
    : createAuthEmailService(env);
  ```
  The original factory is called with exactly its original input in the fallback branch. Local
  selection happens before that factory can inspect provider keys. No invitation guard, audit,
  permission, plugin callback, verification requirement expression, SDK lifecycle, or expiry copy
  was changed. All three local methods exist, so the existing optional invitation callback is wired.
- `src/lib/server/development-auth-email.ts`: local memory store, shared activation predicate,
  origin validation, three capture methods, and recipient-scoped defensive-copy reads.
- `src/routes/__dev/mail/+server.ts`: independently authorized GET developer HTTP API; no UI,
  mutation endpoint, or recipient-selection parameter.
- `src/lib/server/development-auth-email.test.mjs`: direct Node built-in tests with narrowly scoped
  module mocks for `$app/environment` and SvelteKit response helpers. No app startup or config eval.
- This review document.

The existing `auth-email.ts` and `auth-email.spec.ts` were already modified in the shared worktree
before this task and were not edited by this task. The entire original service/templates/Resend
factory behavior remains untouched by this change. Other pre-existing changes are not owned here.

## Activation and fail-closed behavior

Both auth selection and GET use the same `developmentAuthEmailEnabled` predicate:
static `$app/environment.dev === true` AND the existing `developmentRoutesEnabled(env)` exact
`DEV_ROUTES_ENABLED === 'true'` flag. No environment variable, secret, role, or configuration edit
is required or was made. Production/static-dev-false and disabled-development-route modes use the
original auth factory and GET returns an empty 404. These branches are covered by mocked/pure tests,
not a production deployment test.

The configured `BETTER_AUTH_URL` must parse as HTTP(S), have no userinfo, and have hostname
`localhost`, `127.0.0.1`, or `[::1]`. Store scope uses its canonical URL **origin** (scheme, host,
port), not its path. Every captured capability URL must be HTTP(S), have no userinfo, and have
exactly that origin. Sender validation occurs before writing memory. Invalid local configuration
rejects on send with only `DEVELOPMENT_AUTH_EMAIL_UNAVAILABLE`; it never falls through to external
mail. Creating the local service itself does not make unrelated auth initialization fail.
GET returns an empty 404 for an invalid configuration or a mismatching request URL origin.

The origin guard is **not** a network or credential sandbox. It does not establish client IP,
resolve DNS, control proxies, or change the security of existing development routes. No broad LAN
isolation claim is made. A new `getClientAddress` restriction was not added: its behavior through
this running Vite/platform stack could not be reliably verified under the source-only constraints;
no proxy plumbing or new trust scheme was introduced.

## Privacy and retention

- GET requires a non-anonymous authenticated `locals.user` with an email. Missing/anonymous users
  receive an empty 401 after the development/origin gates.
- Only that user's trimmed, lowercased email and the configured origin select messages. Query
  recipients/IDs are ignored. Root has no special access to other recipients' inboxes.
- Responses include `mode: 'local-only'`, the **own inbox** count, and own messages only; never other
  recipient metadata or aggregate counts. All route responses use `Cache-Control: private, no-store`.
  No CORS header is added.
- Records contain a random opaque UUID, numeric timestamp, kind, normalized recipient, canonical
  URL, and supplied copy fields. This captures canonical email inputs, **not rendered Resend HTML**.
- Memory only: versioned `Symbol.for('juno.development-auth-email.v1')` on the same dev SSR
  `globalThis`. Defensive copies on input copy fields and output records prevent caller mutation.
- Global bound of 100 records across origins/recipients; the oldest insertion is evicted. Retention
  is 30 minutes, cleaned lazily on reads/writes. Idle expired data may remain in memory until the
  next operation, but is not returned. This does not change actual token or invitation expiry.
- Same-global module reload survives in the pure test. Persistence across process restart, workers,
  isolates, platform globals, or multiple dev servers is neither provided nor promised. Actual
  runtime/HMR sharing still needs QA. Other traffic can evict records within the shared bound.
- Capture code performs no fetch, external send, file/DB write, or logging. GET does not log its
  response, recipient, or capability URL. Existing request logging is unchanged; do not put secrets
  in API query parameters, logs, screenshots, shared artifacts, or console output.

## Verification evidence

Executed using existing **Node v24.22.0**, without package-manager commands, installs, Vite/Vitest
bootstrap, config evaluation, service startup/shutdown, HTTP/browser activity, or actual emails:

```sh
node --test src/lib/server/development-auth-email.test.mjs
node --check src/lib/server/development-auth-email.ts
node --check src/lib/server/auth.ts
node --check src/routes/__dev/mail/+server.ts
git diff --check -- src/lib/server/auth.ts src/lib/server/development-auth-email.ts src/lib/server/development-auth-email.test.mjs src/routes/__dev/mail/+server.ts
```

Final result: **29 direct Node pure/mock cases passed; 0 failed**. Syntax checks and scoped diff
whitespace check passed. The initial two test-run attempts failed during module setup (missing mocked
`error` export, then incorrect relative route import); both were fixed before the successful run.
These were test setup failures, not app-runtime results.

Coverage: all three kinds; zero fetch/console-info calls in local senders; normalized recipient;
opaque IDs; supplied copy; returned-record privacy; input/output mutation isolation; exact TTL;
100-record capacity; same-global module reload; origin/recipient separation; all three loopback
hosts; five invalid configuration cases; seven capability rejection cases; own-only GET despite
query recipient/ID; absent/anonymous user rejection; request origin/userinfo rejection; exact flag
semantics; static-production denial and no store allocation; exact auth branch source assertion
plus isolated lazy expression execution; original production factory with a mock fetcher only.

The auth wiring case extracts and executes the actual factory expression with spies; it does not
instantiate Better Auth or prove its runtime behavior. The mock provider case is not mail delivery.
Existing Vitest specs (including `auth-email.spec.ts`), full type/lint/build/localization commands,
and actual recipient/browser flows are **UNEXECUTED** under this task's command restrictions.
Node syntax checks are not TypeScript semantic checks. No production runtime PASS is claimed.

## Localization audit

Loaded the translate skill, `docs/i18n.md`, and configured locales (`en`, `cs`, `sk`, `pl`, `hu`,
`uk`). Audited only this task's source diff: no new platform UI, accessibility, validation copy, or
organization-authored content. JSON names/mode/error code are technical development API fields;
empty HTTP error responses introduce no UI labels. No message domains, locale files, or generated
Paraglide files were changed. Localization generation/check commands were not run because they are
outside the explicitly permitted direct Node checks.

## Next-phase private QA procedure (not performed here)

1. Independently review source before email actions. Use the existing running server and unchanged
   configuration. The task did not start/stop anything or read credentials/configuration secrets.
2. As the intended non-anonymous recipient, privately request same-origin `/__dev/mail` in that
   recipient's authenticated browser context. A 200 with `mode: 'local-only'` is the positive gate
   preflight; count may be zero. It reports shared predicate activation, not provider delivery or
   observed message capture. Confirm an actual new captured record after each operation as well.
3. Do not expect Root's inbox to contain invitations addressed to someone else. Use the existing
   development-user switch to authenticate as the real recipient when necessary, including an
   unverified newly created user. No public/unverified mailbox-access bypass was added.
4. Trigger actual invitation/signup/verification flows through existing application boundaries,
   then inspect only that recipient's own API response privately. Follow the returned canonical
   capability as that recipient. Keep tokens/URLs out of shared evidence; report only redacted
   outcomes. Existing Better Auth authorization, audit and expiry rules still govern use.
5. Check duplicate/expired/invalid acceptance paths through actual app behavior in the authorized
   QA phase. If records disappear after a runtime restart or differ between globals, report that
   limitation rather than adding persistence or claiming success. No provider delivery is tested.

No SQL, manual auth-state reads, fixture changes, email action, browser/HTTP request, provider call,
secret/config read or edit, generated-file change, release, or commit was performed for this task.
No review matrix was edited. Source and this document ownership are released for independent review
and subsequent recipient-flow QA; no further edits are pending from this author.
