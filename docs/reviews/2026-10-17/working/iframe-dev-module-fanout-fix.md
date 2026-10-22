# Iframe development module fanout mitigation

## Scope and evidence

This is a narrow Vite development module-pressure mitigation, not a confirmed production defect or a claim that runtime retesting passed. The supplied investigation found that two unmodified snippets mounted correctly in an actual HTTPS parent, while concurrent development hydration failed with Chromium `ERR_INSUFFICIENT_RESOURCES`. Captured graphs contained 1,647 Paraglide URLs, including all 1,644 message files; explicit resource failures covered 1,222/1,286 message files, versus only 5/6 Phosphor failures. No server HTTP 500/429 responses or duplicate-frame loop were found.

## Exact changes

- `/Users/beowulf/code/demdis/juno/vite.config.ts`: changed the existing object export to `defineConfig(({ command }) => ({ ... }))`; added `outputStructure: command === 'serve' ? 'locale-modules' : 'message-modules'` to the existing official Paraglide plugin options. These are exactly three edit sites: opening, plugin option, closing.
- `/Users/beowulf/code/demdis/juno/docs/development.md`: added one short paragraph describing development locale modules, production message modules, automatic ignored-output generation, and unchanged imports/strategy.
- This review record is the only additional authored artifact.

The source configuration was already dirty before this task. A private pre-edit snapshot was used for exact delta verification rather than treating the whole HEAD diff as this change. All prior content is preserved, including plugin ordering, test projects, auth/environment handling, `emitTsDeclarations`, locale strategy, and other options. No CSP, origins, credentials, loaders, additional plugins, dependency prebundling, schema, packages, message content, or generated source were edited. Production `command === 'build'` explicitly retains message modules for existing tree-shaking behavior; no environment heuristic was introduced.

## Static verification

- Installed Paraglide package metadata confirms version 2.23.2. Its `dist/compiler/compiler-options.d.ts`, lines 332–381, supports both output structures, recommends locale modules in development and message modules in production, and documents message modules as the default.
- TypeScript AST parsing passed without syntax diagnostics. Static AST checks confirmed the command-destructuring configuration callback and the single exact output-structure conditional. The Vite configuration was not imported or executed.
- Exact comparison against captured dirty preimages passed for both changed files: only the specified three configuration edits and the single documentation paragraph were present.
- `git diff --check -- vite.config.ts docs/development.md` passed.
- The translate skill and i18n guidance were read. Translation audit was limited to `vite.config.ts` and `docs/development.md`: no user-facing UI copy changes, message-domain changes, locale rewrites, or organization-authored content changes were needed. Translation compilation and localization runners were deliberately not executed under this task's restrictions.
- CLI/helper output and errors were captured privately before execution; only bounded status/boolean/count summaries were emitted. Private scratch files and the newly created review artifact were created with owner-only permissions.

## Automatic generation observation

A single plain filesystem inspection after the patch found 1,645 JavaScript files directly under `src/lib/paraglide/messages`, an existing `_index.js`, and no complete set of the six configured locale modules. Locale-module regeneration was therefore **not observed** at that inspection. This does not establish whether the existing root watcher restarted. No polling, manual restart, forced compilation, generated-file edits, or configuration evaluation was performed. The runtime owner should check the normal official-plugin regeneration on retest; this task did not force it.

## Unexecuted checks and handoff

Runtime/browser iframe retesting, dev-server startup/restart, production build, type-check runner, unit/E2E tests, compiler CLI, and external-provider/worker/queue operations were **not executed**. Static parsing is not a production build or runtime verification. The existing root server and closed browser were left untouched. Runtime retesting remains with its owner; no ticket or matrix status was changed.

No source/runtime leases were acquired by this task; all source work is complete and no leases are retained. No commit, reset, staging, or unrelated worktree cleanup was performed.

## Follow-up: public isolated-build wrapper compatibility

Independent review identified that `scripts/verify-isolated-e2e.ts` generated `mergeConfig(base, overrides)`, which cannot accept the newly command-aware function export directly. The only script change is its generated export line:

```ts
export default async (env) => mergeConfig(typeof base === 'function' ? await base(env) : await base, {
```

The received configuration environment is forwarded unchanged to function bases, and object, Promise, synchronous-function, and asynchronous-function bases are resolved before merging. No command or mode is hardcoded by this resolution. Root, envDir, cacheDir, proof plugin, receipt writing, and run-validation bytes are unchanged; an exact pre-edit snapshot comparison confirmed that the generated export line is the sole script delta. The root Vite configuration and development documentation were not changed by this follow-up.

Static verification passed: TypeScript AST syntax checks for the public script and its extracted generated configuration; exact preimage delta; and `git diff --check` for the script. A self-contained check reconstructed only the returned template via AST, extracted only its export expression, and used mock base values, a mergeConfig stub, fake process values, and a fake filesystem function. All four base forms resolved before merging; both function forms received the identical supplied environment object. Existing overrides reached the stub unchanged. No receipt filesystem calls were made. The public script itself, real Vite/Kit/configuration/SDK modules, and browser code were not imported or evaluated.

No isolated run, E2E execution, new test runner, dependency command, server/CLI/browser interaction, SDK initialization, generated-file edit, pin update, or private harness change was performed. Runtime and production-build verification remain unexecuted and owned by the runtime retester. No ticket or matrix status changed. No source/runtime leases were acquired or retained; all source work is released.
