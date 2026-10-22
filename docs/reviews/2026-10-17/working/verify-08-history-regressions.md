# Slice 08 — independent bounded history-regression verification

## Decision: VERIFIED

No blockers found for this **verification-only ordinary focused regression result**. Independently read the complete `finish-08-history-regressions.md`, inspected the existing helper, component, specs, route, repository import boundary and original Vite configuration, then reran exactly its two normal commands sequentially. The author's completed evidence was not treated as missing because its agent reached a turn limit.

This does not accept all of ticket 08, certify release/migration readiness, or expand the authorized scope. No implementation edits, fixes, new tests, agents, next-ticket work or candidate operations were performed.

## Safety and evidence review

- The helper suite exercises URL/FormData parsing and normalization. Its descriptive Back/Forward case is a pure roundtrip, not browser-history integration.
- The server spec replaces the entire request-organizations context, including repository lookups, source reads, `listRuns` and `requestRun`. The action tested rejects the foreign output before requesting work. The real error-class import reaches schema declarations, configuration helpers and repository factory definitions; database/client and authorization imports are type-only. This is not a real repository authorization or execution test.
- The component spec mocks forms, navigation and page state. The normal Chromium project config has no saved storage state. It verifies combined draft preservation, weight removal and `goto` flags after synthetic popstate; it does not prove every real Back/Forward, focus, race, restoration failure, submission guard or owner-remount path.
- Existing component source uses shallow foreground URL edits and actual-address-bar same-path restoration with replace/invalidate/state, guarded restoration, inert controls and cleanup. Source inspection is not additional runtime coverage.
- Original Vite serve-mode Paraglide locale-module output was retained. No config, SDK/private SOURCE/E2E/native harness, adapter override, installation, dependency copying/linking/repair, standalone compile/check/build or broad test run was used.
- No app restart, HTTP health probe, dev-cli/auth/data access, real database/provider/worker/queue/analysis operation or saved-auth-file inspection/hash was performed. No claim of globally unchanged databases or runtime health is made.

## Independent executions

Working directory: `/Users/beowulf/code/demdis/juno`. Exact prefix for each execution:

```sh
/usr/bin/env -i HOME=/Users/beowulf PATH=/tmp/juno-creation05.Mzm1sd/bin:/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin:/usr/bin:/bin COREPACK_HOME=/tmp/juno-release-execution-j87acj6_/corepack COREPACK_ENABLE_NETWORK=0 COREPACK_ENABLE_DOWNLOAD_PROMPT=0 GIT_OPTIONAL_LOCKS=0 CI=1
```

Commands following that prefix:

```sh
pnpm exec vitest run --project=server 'src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/_components/analysis-workspace.spec.ts' 'src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/explore/workspace.server.spec.ts'
pnpm exec vitest run --project=client 'src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/_components/analysis-draft.svelte.spec.ts'
```

| Independent execution | Files passed | Tests passed | Failed | Exit |
| --- | ---: | ---: | ---: | ---: |
| Normal server project | 2 | 23 | 0 | 0 |
| Normal managed Chromium project | 1 | 1 | 0 | 0 |

One execution per command, no repairs or reruns. Counts extracted from fresh normal runner summaries, with no failure summary detected. Private captures: `/tmp/juno-08-independent-v3n7q/server.log`, `client.log`, corresponding `.exit` files and private before/after manifests. All CLI/helper/Git/package stdout and stderr were shell-redirected privately before execution. Capture directory mode 0700 and capture files mode 0600, with umask 077 at creation; no raw capture/fixture/failure output is published. Public helper-script source is separate from captures inside the same private directory.

## Source and Git preservation

HEAD before and after: `15daacbb5e973af9bec81a4814aba90e7c93c474`. All 14 selected source/config/package/lock hashes matched the author's values before execution and remained identical afterward. The table records each before SHA256; after equality is true for every row. `report/` below abbreviates `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/`.

| Selected path | Before SHA256 | After equal |
| --- | --- | --- |
| `report/_components/analysis-workspace.ts` | `1b9924574fd6ff68fc6ee110f98e826109473b1d8b70998edaa8d913209dea17` | true |
| `report/_components/ExploratoryAnalysisForm.svelte` | `da7da2193b18585b497b92e21c43163b09fba4d98d36d2f31e7afa8c29e61452` | true |
| `report/_components/ExploratoryAnalysisRun.svelte` | `c3e1a2c000331323d12f031c9582d1d2a8701a75fe3577f70c9eaef0fba2f02b` | true |
| `report/_components/analysis-workspace.spec.ts` | `4cd0bfc56a481168e55f79f94d125754db927a89c3fd9a5c24d8d149f318179e` | true |
| `report/_components/analysis-draft.svelte.spec.ts` | `b888d7a4997445c3a965b64cde0e62701e04bb84ae60168070d80a7da8b6e36c` | true |
| `report/explore/+page.svelte` | `f376f563d39b67f616d1f56b54cf5e54759cb41bba94d9b3b1f1cfa4e962ba08` | true |
| `report/explore/+page.server.ts` | `f25468e302e2cdfaac9985f2130d7211627b0b6f934413ac4948859c82b0c857` | true |
| `report/explore/workspace.server.spec.ts` | `59e636081def9d773e92c7d875f50537624f731cbbd18308387c3f82d5b1f999` | true |
| `src/lib/server/conversation-exploratory-analysis-form.ts` | `0d3342480659e5ddf47fdcfbc219fc69e61a1daf246d7f2b31b391ef81b2b7cc` | true |
| `src/lib/server/conversation-report-configuration.ts` | `5edb28a0a7eab072a136692cb54e8ab037510809581bfc8ec64cd99ec26716ca` | true |
| `package.json` | `fd527b1c174dc8b11a41874ce123ccd7065ef48671a603e1b9b62ba9d90dda79` | true |
| `pnpm-lock.yaml` | `854da65efc9db7a9fe3b9fd9d1113e32bdcf4be6988577126b5bd65a5d5b80a9` | true |
| `vite.config.ts` | `1a371683016dc8bd79842424e3f155d0401f8c7bdb4f47172ff91f67e7777ca5` | true |
| `project.inlang/settings.json` | `e5ccd4fc83a194137790f1fadab8f59fa242a38fd56b75b129b24f4be41a0c08` | true |

All Git reads used `GIT_OPTIONAL_LOCKS=0`. Before/after test snapshots, before writing this report:

| State | Before SHA256 | After SHA256 |
| --- | --- | --- |
| HEAD command output | `dd421a4d7f7b616e66a54fc7f03f3cc30f9f7a73947f99cfa7ee647eaa23e640` | `dd421a4d7f7b616e66a54fc7f03f3cc30f9f7a73947f99cfa7ee647eaa23e640` |
| Index bytes | `8cd4295e64e1616d2aa3704b489072c53fa8dc671bb7f86775b69f654f8ee9a6` | `8cd4295e64e1616d2aa3704b489072c53fa8dc671bb7f86775b69f654f8ee9a6` |
| Full porcelain status | `6097ffc853aedc77f3d52612c0c6aaf4c2ff56f911f279feafb6034786131b3b` | `6097ffc853aedc77f3d52612c0c6aaf4c2ff56f911f279feafb6034786131b3b` |
| Status excluding assigned report | `651c4d68fe63bc24b3ab7c335c7ae844bf37491a2f02394fa23c975c5654e852` | `651c4d68fe63bc24b3ab7c335c7ae844bf37491a2f02394fa23c975c5654e852` |

These are independent snapshots of an already dirty shared worktree, not an assertion that the current index/status hashes equal the earlier author's baseline. This assigned report is the sole intended Root write. A final post-report snapshot independently confirmed selected hashes, HEAD, index, status excluding this assigned report and process tuple preserved; the full status gained exactly one entry. PID 62915 identity/start tuple equality was true across tests, captured using only PID, UID, start time and executable name; argv, process environment and parent arguments were not inspected. No runtime-health inference follows.

## Independently measured generated/cache scope

| Path | Before files | After files | Added | Removed | Changed content |
| --- | ---: | ---: | ---: | ---: | ---: |
| `src/lib/paraglide` | 25 | 25 | 0 | 0 | 0 |
| `.svelte-kit` | 1305 | 1305 | 0 | 0 | 1 |
| `node_modules/.vite` | 1009 | 1009 | 0 | 0 | 1 |
| `node_modules/.vite-temp` | 9 | 9 | 0 | 0 | 0 |
| `node_modules/.cache` | 1 | 1 | 0 | 0 | 0 |
| `project.inlang/cache` | 0 | 0 | 0 | 0 | 0 |

Changed paths were `.svelte-kit/generated/server/internal.js` and `node_modules/.vite/vitest/da39a3ee5e6b4b0d3255bfef95601890afd80709/results.json`. These are ordinary generated/test-cache changes, not source edits. Independent counts need not repeat the author's earlier two/six changed-content counts. No manual cleanup, restoration or generated edits occurred. Scope is the listed trees, not an exhaustive filesystem audit.

## Coverage boundary

Fresh evidence is only **2 server files / 23 tests PASS plus 1 managed Chromium case PASS**. Historical runtime 7/0 is not fresh and is not summed. No candidate tests, including its separately reported 697 tests, are attributed to Root analysis. Genuine overlapping actors/runs, schema 0022/data/executor behavior, real authorization and analysis execution remain outside this authorization. No full-08 acceptance, analysis closure, migration proof or release readiness is asserted.
