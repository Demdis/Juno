# Slice 08 — ordinary post-history regression verification

## Decision: READYFORINDEPENDENTREVIEW

Verification only on shared Root, HEAD `15daacbb5e973af9bec81a4814aba90e7c93c474`. No analysis implementation edits, candidate changes, new harness, installation, worker, queue, SQL, provider, authentication or application/browser CLI operations. Existing history fix retained. Reviewed remaining-audit section 08, ticket 08 history, development/frontend conventions, normal Vite configuration, existing specs and safety-relevant installed plugin code.

## Safety boundary

- Pure workspace suite reaches URL/FormData helpers, configuration normalization, Zod and card-answer constants, not database clients.
- Server suite hoists a complete `createRequestOrganizationsContext` double: repository, sources, listRuns and requestRun. The real error-class import also loads schema declarations/Drizzle, configuration helpers and repository factory definitions; database/client and authorization references are type-only. Factories/database methods are not invoked. The action case rejects foreign output before requestRun; no real analysis is requested.
- Chromium suite renders only the form and local UI dependencies. `$app/forms`, state and navigation are mocked; no Run submission or real route/auth/database interaction. No saved storage state is configured.
- Installed official Paraglide 2.23.2 Vite plugin seeds prior output and compiles with `cleanOutdir:false`; normal serve/test uses the same locale-module output as the running dev server. Installed Vitest namespaces caches under `.vite/vitest/<project hash>`. Cloudflare emulation is lazy and unused by these mocked component/server calls. Evlog auto-import generation is not enabled; Sentry upload token excluded.
- Used `env -i` with only HOME, pinned PATH, COREPACK_HOME, COREPACK_ENABLE_NETWORK=0, COREPACK_ENABLE_DOWNLOAD_PROMPT=0, GIT_OPTIONAL_LOCKS=0 and CI=1. No DB/provider/auth/integration opt-in exports or adapter override. No manual secret/env/auth file inspection. Normal framework config loading remained unchanged.
- Direct `pnpm --version` and nested `pnpm exec pnpm --version` independently matched 11.21.0. Installed Vitest/browser provider 4.1.10, Vite 8.2.1, Kit 2.70.2, Cloudflare adapter 7.2.9, Playwright 1.62.1; standard managed Chromium/headless-shell revision 1234 present. No host-global test tooling.

## Exact focused executions

Working directory `/Users/beowulf/code/demdis/juno`; command prefix:

```sh
/usr/bin/env -i HOME=/Users/beowulf PATH=/tmp/juno-creation05.Mzm1sd/bin:/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin:/usr/bin:/bin COREPACK_HOME=/tmp/juno-release-execution-j87acj6_/corepack COREPACK_ENABLE_NETWORK=0 COREPACK_ENABLE_DOWNLOAD_PROMPT=0 GIT_OPTIONAL_LOCKS=0 CI=1
```

Commands after that prefix, sequentially:

```sh
pnpm exec vitest run --project=server 'src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/_components/analysis-workspace.spec.ts' 'src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/explore/workspace.server.spec.ts'
pnpm exec vitest run --project=client 'src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/_components/analysis-draft.svelte.spec.ts'
```

| Execution | Files passed | Tests passed | Failed | Exit |
| --- | ---: | ---: | ---: | ---: |
| Server | 2 | 23 | 0 | 0 |
| Managed Chromium | 1 | 1 | 0 | 0 |

Counts freshly measured from the normal runner summaries, not historical evidence. No repairs or reruns. Private captures `/tmp/juno-08-history.uvSuBz/server.log`, `client.log`, corresponding `.exit` files. All CLI/helper stdout/stderr redirected before execution; umask 077, private directory 0700 and captures 0600. No raw captures reproduced here.

## Preservation

Before/after selected file and Git state equality: **true**. Git snapshots taken with `GIT_OPTIONAL_LOCKS=0` before this report was created. Report is the sole intended deliverable addition; no source/index/HEAD mutations. PID 62915 process identity/start tuple unchanged: **true** (no HTTP/browser probe; not a runtime health certification). Saved auth/browser files were neither read nor hashed.

| Selected path | Before SHA256 | After SHA256 |
| --- | --- | --- |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/_components/analysis-workspace.ts` | `1b9924574fd6ff68fc6ee110f98e826109473b1d8b70998edaa8d913209dea17` | `1b9924574fd6ff68fc6ee110f98e826109473b1d8b70998edaa8d913209dea17` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/_components/ExploratoryAnalysisForm.svelte` | `da7da2193b18585b497b92e21c43163b09fba4d98d36d2f31e7afa8c29e61452` | `da7da2193b18585b497b92e21c43163b09fba4d98d36d2f31e7afa8c29e61452` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/_components/ExploratoryAnalysisRun.svelte` | `c3e1a2c000331323d12f031c9582d1d2a8701a75fe3577f70c9eaef0fba2f02b` | `c3e1a2c000331323d12f031c9582d1d2a8701a75fe3577f70c9eaef0fba2f02b` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/_components/analysis-workspace.spec.ts` | `4cd0bfc56a481168e55f79f94d125754db927a89c3fd9a5c24d8d149f318179e` | `4cd0bfc56a481168e55f79f94d125754db927a89c3fd9a5c24d8d149f318179e` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/_components/analysis-draft.svelte.spec.ts` | `b888d7a4997445c3a965b64cde0e62701e04bb84ae60168070d80a7da8b6e36c` | `b888d7a4997445c3a965b64cde0e62701e04bb84ae60168070d80a7da8b6e36c` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/explore/+page.svelte` | `f376f563d39b67f616d1f56b54cf5e54759cb41bba94d9b3b1f1cfa4e962ba08` | `f376f563d39b67f616d1f56b54cf5e54759cb41bba94d9b3b1f1cfa4e962ba08` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/explore/+page.server.ts` | `f25468e302e2cdfaac9985f2130d7211627b0b6f934413ac4948859c82b0c857` | `f25468e302e2cdfaac9985f2130d7211627b0b6f934413ac4948859c82b0c857` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/explore/workspace.server.spec.ts` | `59e636081def9d773e92c7d875f50537624f731cbbd18308387c3f82d5b1f999` | `59e636081def9d773e92c7d875f50537624f731cbbd18308387c3f82d5b1f999` |
| `src/lib/server/conversation-exploratory-analysis-form.ts` | `0d3342480659e5ddf47fdcfbc219fc69e61a1daf246d7f2b31b391ef81b2b7cc` | `0d3342480659e5ddf47fdcfbc219fc69e61a1daf246d7f2b31b391ef81b2b7cc` |
| `src/lib/server/conversation-report-configuration.ts` | `5edb28a0a7eab072a136692cb54e8ab037510809581bfc8ec64cd99ec26716ca` | `5edb28a0a7eab072a136692cb54e8ab037510809581bfc8ec64cd99ec26716ca` |
| `package.json` | `fd527b1c174dc8b11a41874ce123ccd7065ef48671a603e1b9b62ba9d90dda79` | `fd527b1c174dc8b11a41874ce123ccd7065ef48671a603e1b9b62ba9d90dda79` |
| `pnpm-lock.yaml` | `854da65efc9db7a9fe3b9fd9d1113e32bdcf4be6988577126b5bd65a5d5b80a9` | `854da65efc9db7a9fe3b9fd9d1113e32bdcf4be6988577126b5bd65a5d5b80a9` |
| `vite.config.ts` | `1a371683016dc8bd79842424e3f155d0401f8c7bdb4f47172ff91f67e7777ca5` | `1a371683016dc8bd79842424e3f155d0401f8c7bdb4f47172ff91f67e7777ca5` |
| `project.inlang/settings.json` | `e5ccd4fc83a194137790f1fadab8f59fa242a38fd56b75b129b24f4be41a0c08` | `e5ccd4fc83a194137790f1fadab8f59fa242a38fd56b75b129b24f4be41a0c08` |
| `git_head` | `dd421a4d7f7b616e66a54fc7f03f3cc30f9f7a73947f99cfa7ee647eaa23e640` | `dd421a4d7f7b616e66a54fc7f03f3cc30f9f7a73947f99cfa7ee647eaa23e640` |
| `git_index` | `61e275106c7779fd916d7fbae0159b26a7a47b1cfd3121dd0e6bce9db84ba80a` | `61e275106c7779fd916d7fbae0159b26a7a47b1cfd3121dd0e6bce9db84ba80a` |
| `git_status` | `2049ba98982fa092d72e68f02277716918ee0d669e5903665afc68efb570055c` | `2049ba98982fa092d72e68f02277716918ee0d669e5903665afc68efb570055c` |

## Generated/cache scope

| Path | Before files | After files | Added | Removed | Changed content |
| --- | ---: | ---: | ---: | ---: | ---: |
| `src/lib/paraglide` | 25 | 25 | 0 | 0 | 0 |
| `.svelte-kit` | 1305 | 1305 | 0 | 0 | 2 |
| `node_modules/.vite` | 1009 | 1009 | 0 | 0 | 6 |
| `node_modules/.vite-temp` | 9 | 9 | 0 | 0 | 0 |
| `node_modules/.cache` | 1 | 1 | 0 | 0 | 0 |
| `project.inlang/cache` | 0 | 0 | 0 | 0 | 0 |

Official generated/test-cache writes are not source edits or evidence of a standalone compile/build. No manual generated edits, cache cleanup, repair or restoration was performed. Cache snapshots cover the paths listed, not every filesystem side effect; generated contents and raw private manifests are not reproduced. Hash preservation is not a claim of globally unchanged data or runtime health.

## Remaining limits

This closes only ordinary focused post-history-change regression coverage. The browser case uses navigation mocks, not real-app Back/Forward; previous runtime 7/0, workspace 29+1 and pure mocks 4 remain separate historical evidence, not additive. No overlapping actors/runs, actual analysis execution, populated drilldown/run-adjust, migration readiness or release certification was tested. No candidate tests are attributed to Root analysis, and overall ticket 08 is not declared complete. Independent review is the next boundary; no other slice started.
