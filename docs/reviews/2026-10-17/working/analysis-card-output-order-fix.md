# 07-S01 — bounded source-only card-output ordering fix

## Scope and disposition

Canonical finding read in full at
`/Users/beowulf/code/demdis/juno/docs/reviews/2026-10-17/working/acceptance-07-analysis-flow.md`,
including section **07-S01**. Its original source observation and runtime history remain untouched.
This follow-up fixes source ordering only, pending parent review; it does not certify populated UI
or a successful analysis pipeline. Actual acceptance counts remain **12 PASS / 0 FAIL / 4 BLOCKED**.
**07-14 remains blocked until an approved trusted real worker result can be inspected.** No matrix
or ticket status was edited.

Only application source changed:
`/Users/beowulf/code/demdis/juno/src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/_components/ExploratoryAnalysisRun.svelte`.
The file was already untracked at entry; a HEAD diff cannot represent this bounded edit. The exact
entry-source-to-exit-source change is below. No existing work was replaced or formatted.

## Exact source diff

```diff
@@
 		{#if selectedReport}
+			{#if view === 'run' && data.cardOutputs}
+				<AggregateCardOutput output={data.cardOutputs} />
+			{/if}
 			<article class="w-full min-w-0 overflow-hidden rounded-[28px] border bg-card">
 				<ReportClusterAnalysis
@@
 			</article>
-			{#if view === 'run' && data.cardOutputs}
-				<AggregateCardOutput output={data.cardOutputs} />
-			{/if}
 		{:else}
```

The whole existing conditional moves before the article in the same `selectedReport` consequent.
It remains after result metrics and view tabs. The article, its classes, and its cluster/table
children are unchanged. The aggregate retains its existing common parent, width/spacing context,
props and Svelte context; no new wrapper or semantic element is introduced.

Effective visibility remains: not pending; neither failed nor insufficient-data; exploratory report
present; selected report present; `view === 'run' && data.cardOutputs`. In particular the move does
not put cards in the canonical view, missing-selected-report fallback, or loading/failure branch.
The ready derivation, configuration/Run/Save positions, language callbacks, scoped data, frozen run
identity bindings, links, authorization and repository/worker logic are untouched.

## Checks actually executed

Direct installed **Node v24.22.0**, no package manager, configuration evaluation or bootstrap:

- **PASS:** installed `svelte/compiler` **5.56.9**, `parse(source, { modern: true })` on entry and
  exit source. Traversed the markup fragment's actual `Component` nodes, not import-text offsets.
  Old order: `ReportClusterAnalysis`, `ReportStatementsTable`, `AggregateCardOutput`.
  New order: `AggregateCardOutput`, `ReportClusterAnalysis`, `ReportStatementsTable`.
- **PASS:** strict comparison of exact old/new aggregate conditional subtree (guard and props),
  exact component markup for all three components, and their enclosing IfBlock test sequences.
  The surrounding `else`/`else if` branch structure is unchanged by the same-parent move.
- **PASS:** removing the unique moved three-line block from entry and exit source gives
  byte-identical strings. This also proves no copy, imports, callbacks, data transforms, helpers,
  fallback logic or other source changes were introduced.
- **PASS:** focused installed Prettier check, without loading project configuration:

  ```sh
  node node_modules/prettier/bin/prettier.cjs --no-config --ignore-path /dev/null --plugin prettier-plugin-svelte --use-tabs --single-quote --trailing-comma none --print-width 100 --check 'src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/_components/ExploratoryAnalysisRun.svelte'
  ```

- **PASS:** `git diff --check -- 'src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/_components/ExploratoryAnalysisRun.svelte'`.
  This Git check does not cover the already-untracked file; exact block identity and Prettier cover
  its changed whitespace directly.
- **UNEXECUTED:** focused ESLint. Project resolution found neither `eslint/bin/eslint.js`,
  `svelte-eslint-parser`, nor `@typescript-eslint/parser`. A global ESLint executable exists, but
  no project Svelte lint parser was resolved. No installation or config evaluation was attempted;
  a parser-free global invocation would not establish meaningful Svelte lint coverage.
- **UNEXECUTED:** existing unit tests, Vitest, full checks/build, runtime/browser verification.
  No test harness, synthetic result, playground, route or fixture was added.

## Localization audit and safety

Read AGENTS, development/frontend guidance, translate skill and i18n documentation. Audited the
bounded source diff: only the existing component conditional moved, with no text or message calls
added/changed. No new platform messages, domains, accessibility copy, errors or organization-authored
content; no localization files changed. All-locale recompilation/translation was unnecessary and
not run for this no-new-copy change.

No browser, HTTP, authentication, SQL, credentials, secret configuration, `.dev.vars`, private
captures, provider/worker/job requests, package manager, SDK, harness, fixture or commit operation.
No runtime state was rechecked or changed by this source-only work. Parent's last observed Root5184
UP / Themis EN / grants0 / 103 conversations / 13 members remains historical runtime evidence,
not a new assertion of observation here.

All source and documentation ownership is **RELEASED** for parent review. Pending work is solely
trusted real-result runtime verification under a separately approved execution/data policy; this
patch grants no permission to enqueue work or fabricate pipeline proof.
