# Retired organization iframe setup — native POST fix

## Change

Updated only `src/routes/(org)/o/[organizationSlug]/admin/settings/embeds/+page.server.ts` and its focused `page.server.spec.ts` (plus this report). Preserved the coordinator's existing retirement implementation and unrelated shared work.

- Shared narrow request helper resolves the organization from the route slug, returns the existing localized 404 if absent, and requires `organization:update` against the trusted ID.
- GET and **each** named action independently call that helper through their own request-bound context; no layout/load authorization is assumed.
- Authorized `updatePolicy`, `createHost`, `updateHost`, and `setHostStatus` now **throw Kit HttpError 410** using existing `conversation_admin_distribution_retired_description` copy, rather than returning `fail(410)` with an internal code. Kit's native HTML error path skips the redirecting leaf load.
- Authorized GET remains 303 to the encoded canonical organization settings path.
- No old form body is parsed; no configuration read, mutation, SQL, migration, source/host change, global iframe enablement, or repository bypass was added. Original data and legacy rows were untouched. No browser, saved-auth, shared server, package manager, install, network, or commit commands were used.

## Verification actually run

Existing Node: `/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node`. All tools invoked via installed package CLI files, **not pnpm**.

- Focused server Vitest: **25/25 passed** after formatting. Command: `node node_modules/vitest/vitest.mjs run --config .dev/retired-native-post-fix/vitest.config.mjs --configLoader runner` with the absolute Node above. Ignored private config contains only the focused server include, `$lib` alias and owned cache, with no application/Cloudflare plugins. Test repository context is mocked; DB URLs are explicitly unreachable `postgres://unused:unused@127.0.0.1:1/retired_post_test`, auth/analysis URLs `http://127.0.0.1:1`, Sentry token removed and DSN empty.
- Tests cover canonical GET redirect; GET plus all four actions' missing-organization/unauthenticated/forbidden precedence; all four direct actions' `isHttpError(..., 410)`, existing localized message, trusted-ID permission and untouched body; old failure/redirect reproduction and four corrected error/no-leaf-load cases.
- Pipeline scope: installed Kit's **real `handle_action_request` dispatcher**, plus a focused model of the HTML leaf-load/error branch inspected in installed `runtime/server/page/index.js`. **Not the full SSR renderer and not native authenticated HTTP proof.** An exploratory full-renderer fixture was abandoned because standalone imports require Kit's virtual rendering environment; it is not part of the final passing test or an acceptance claim.
- Focused installed Prettier check, ESLint and `git diff --check`: **PASS**.
- Installed `typescript/bin/tsc --noEmit --project tsconfig.json`: **exit 2**, unrelated Svelte-module export errors plus concurrent settings/moderation test diagnostics; **no diagnostics in the two owned files**. Log: `.dev/retired-native-post-fix/tsc.log`.
- Installed `svelte-check/bin/svelte-check --tsconfig ./tsconfig.json`: **exit 1**, 2 errors and 4 warnings, **none in owned files**. Errors were concurrent `settings/settings-repeat-save.svelte.spec.ts:294` (`HTMLButtonElement` vs Svelte `append`) and `statements/[statementId]/moderation-reason.ssr.spec.ts:22` (fixture cast missing inherited `PageData`). Left to their respective owners. Log: `.dev/retired-native-post-fix/svelte-check.log`.
- Scoped translate audit loaded the skill/i18n guidance; reused existing copy with no new English literal or message/generated-file edits. Existing admin-distribution domain key parity and retired-message placeholder/nonempty checks **PASS for en, cs, sk, pl, hu, uk**. No message compilation was needed; broad suites/build/localization generation were not run.

## Remaining native gate

Independent runtime owner **47** must still probe actual authenticated `Accept: text/html` native POSTs for all four named actions, without following redirects, after all app fixes land: expect HTTP **410**, localized safe retirement copy and no Settings redirect/mutations. Recheck authorized GET **303** to canonical Settings. Direct tests and the dispatcher/leaf-load model do **not** close this native HTTP gate or supersede the round-3 runtime failure evidence.
