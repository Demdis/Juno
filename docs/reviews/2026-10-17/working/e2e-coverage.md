# Conversation placement E2E coverage — review draft, runtime UNEXECUTED

Scope: new `tests/e2e/conversation-placement.e2e.ts` only, plus this note. No
application, schema, locale, loader, existing embed test, isolated-env helper,
Playwright configuration or harness changes. No commits. Ready for independent
**test-definition review**, not acceptance sign-off or permission to execute.

## Authored cases

1. **New conversation mode, positive:** direct valid placement with an active own
   source, blank description, channel, required exact `https://allowed.example.test`
   origin, null host, and disabled organization embed policy. Assert real frame
   HTTP 200, exact CSP and no-store, actual generated v2 snippet mounting and
   resize, first card, real Agree command, second card, durable vote joined to
   canonical first-touch source/channel, and resumed progress on reload.
2. **Exact-origin negatives (two tests):** child subdomain and unrelated denied
   HTTPS host. Require the real frame's exact CSP and a positive browser
   `frame-ancestors` violation, not just absence of UI. Assert no placement resume
   credentials were issued. These test browser framing enforcement; they do not
   claim crafted remote-command origin forgery coverage.
3. **Inactive source:** disable the new placement's own source before navigation;
   assert real HTTP 404 both directly and in the generated iframe, no voting UI,
   and no placement participation credentials.
4. **New-mode disable:** first mount and successfully vote; capture own placement
   participant vote/submission counts (expected 1/0). Disable placement directly
   in the owned fixture DB. **Without reloading or reinitializing**, click Agree
   on the already-mounted second card using its previously valid context/resume
   credential. Observe the real remote POST and require canonical server
   `Embed unavailable.` denial, unchanged vote/submission counts and unchanged
   second card. Only then reload and require frame/direct HTTP 404.
5. **Read-only legacy disable:** same working-frame/positive-vote/mounted-command
   denial/count-preservation/reload sequence, using an explicitly legacy record
   with null source and inherited origin rules (the UI's read-only category).
   While still working, all four historical org setup POST actions must return
   410. No authenticated admin workflow is claimed: status changes here are
   fixture SQL, and retired-action probes are anonymous real HTTP requests.

Six Playwright tests total (two origin variants and two disable variants).
No backend/iframe/command/response mocking and no skip or timeout/retry overrides.

## Fixture safety and ownership

- No eager module DB handle. The test-scoped fixture calls the existing fail-closed
  `isolatedEnvironment`, checks its app origin against Playwright's base URL,
  calls `assertRuntimeProof`, and checks `assertOwnedDatabase` before any writes.
  It also requires the existing global-setup demo conversation and policy rows.
- Only the explicit fresh organization DB whose name and ownership marker match
  the current run can be written. No `.dev.vars`, fallback database names,
  local/staging DB reuse, database creation or migration execution.
- Source, placement and locator IDs include the run identity, random UUID and
  per-fixture index. Every attempt/retry gets fresh IDs. No source/channel tokens
  or resume credentials are extracted/printed; persistence checks join by the
  test-owned placement ID.
- Shared demo policy is restored exactly in fixture teardown after ownership
  revalidation. This intentionally requires the current single-worker contract
  and fails closed if workers change. Unique records remain until the parent
  harness drops its fresh DB; tests do not delete participant history.
- Uses only Playwright's managed page/request fixtures. No browser launches,
  process spawning, server/build commands or process ownership code.
- Harness author 9f is revising ownership contracts. Independent review must
  reconcile this use of the existing exported proof helpers with the finalized
  harness before authorizing execution. This note does not certify that harness.

## HTTPS transport: explicit unverified gate

`page.route` fulfills **only** the exact synthetic outer document at three reserved
HTTPS test origins. It embeds markup from the real `buildEmbedLoaderMarkup`
generator, whose `/embed/v2.js`, iframe and commands all target the owned loopback
HTTP app. No external publisher/network access is needed. The browser's outer
origin stays HTTPS; no TLS server or production validator relaxation is added.

Whether Chromium permits this HTTPS-to-HTTP-loopback loader/frame combination
must be verified in the later authorized run. It is **not assumed proven** by
writing the test. If mixed-content/private-network policy blocks it, record the
narrow requirement for a harness-owned HTTPS app transport. Do not switch the
new-mode allowlist to HTTP or substitute mocked frame/backend responses. The
existing HTTP legacy-origin tests cannot establish new-mode HTTPS acceptance.

## Explicit remaining coverage boundaries

- **Cross-tenant source authoring refusal:** not represented as a fake runtime
  fixture. A placement/source cross-tenant pair is prohibited by the composite
  source FK. Faithful HTTP create/update coverage needs an authorized test admin
  fixture plus two tenant/source contexts, or an approved existing equivalent;
  there is no such reusable fixture in the reviewed embed E2E/global setup.
  Do not bypass constraints or claim direct valid inserts cover UI authorization.
- **Source/channel first-touch across iframe → hosted → full report → return →
  vote**, competing entries, and two channels: still an acceptance gate. The
  bounded positive case verifies only iframe vote attribution and reload resume.
  Existing embed E2E helpers have no reusable hosted/report-return flow; no fake
  links or guessed report fixture are added. Direct inserts do not cover source
  chooser search, missing/out-of-scope source form validation, creation/auth,
  optional-description editing, locator preservation, or no-placement creation.
- Status SQL proves runtime revocation, not the admin distribution `setStatus`
  action, UI read-only controls or event auditing. Mounted-command denial expects
  the current runtime's canonical unavailable error (404 semantics); generic
  transport failure must not satisfy the test.
- No actual remote site, production credentials, browser auth, DB creation,
  migrations, server, production build or E2E/browser execution was performed.

## Static checks only

- New-file ESLint: clean after replacing an empty fixture pattern with a useful
  baseURL contract check.
- Standalone TypeScript: clean with `tsc --ignoreConfig --noEmit --target ES2022
  --module ESNext --moduleResolution bundler --esModuleInterop --skipLibCheck
  --types node tests/e2e/conversation-placement.e2e.ts`.
  Initial invocation without `--ignoreConfig` was refused by TS5112; no app fix.
- New-file Prettier check: clean.

These checks do not execute the test module, prove browser transport, validate SQL
against a running DB, establish migration readiness, or mean the E2E tests PASS.
Runtime remains **UNEXECUTED**, pending independent review and coordinator/harness
safety approval.
