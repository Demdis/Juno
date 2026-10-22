# Independent narrow static review

## Blocker

**P1 — callback export breaks the isolated E2E build wrapper.** Introduced at `/Users/beowulf/code/demdis/juno/vite.config.ts:12`. `/Users/beowulf/code/demdis/juno/scripts/verify-isolated-e2e.ts:249–252` imports that default export as `base` and emits `mergeConfig(base, {...})`. The installed Vite implementation explicitly rejects function arguments (`node_modules/vite/dist/node/chunks/node.js:2915–2916`). Consequently the isolated production-shaped E2E build configuration cannot load after this change. Update that wrapper to export a configuration callback and resolve `base` with the supplied configuration environment before merging. This is a static source finding, not an executed failure.

## Other checks

- Installed Paraglide 2.23.2 declarations, lines 332–381, support and recommend exactly these development/production output structures. Production and the standalone compiler retain message modules and their tree-shaking behavior.
- Vitest's installed `defineConfig` overload accepts callbacks. Nested project `extends` resolves a config-file path; Vite's loader evaluates function exports with the configuration environment before merging. Ordinary `scripts/dev-server.ts` launches `vite dev`, not an object spread of the export.
- Official compiler source retains the messages barrel and shared runtime locale lookup; strategy and application imports are unchanged. No manual generated-code changes are required.
- The development paragraph accurately describes intent. No Phosphor change is warranted by the supplied evidence.

## Limits

Read-only public-source/type/git-diff review, plus this report only. No configuration evaluation, compilation, tests, builds, browser/runtime operations, private state reads, or provider calls. Two-frame Chromium resource failures and 1,644-message fanout are supplied investigation evidence, not independently reproduced here. No production-fault claim; runtime retesting remains with owner 619. The unrelated pre-existing documentation paragraph was excluded from findings.

## Follow-up: blocker resolved in source

Independently reread only `scripts/verify-isolated-e2e.ts:247–264`. Its generated export now uses `async (env) => mergeConfig(typeof base === 'function' ? await base(env) : await base, {...})`. This forwards the complete Vite configuration environment unchanged to function exports and awaits their result; object and promised-object exports are also resolved before merging. The configuration callback therefore preserves the build command for the message-module branch. Compared with the source excerpt captured during the initial review, run validation, imports, override fields, proof-plugin checks, receipt writing, and remaining generated body are unchanged; only the export/merge line changed. The sole blocker above is resolved by static source inspection. No mock cases, tests, actual configuration/SDK evaluation, build, or runtime operations were independently executed. This is not runtime approval; owner 619 retains restart and two-iframe verification.
