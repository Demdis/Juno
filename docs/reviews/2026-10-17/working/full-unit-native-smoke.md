# Full-unit native-browser smoke results

## Single authorized attempt — 2026-10-18T15:32:53.695926Z

**FAILED / cleanup unproven. No retry, repair, broad kill, or full-run authorization.**

Exactly one invocation of `native-smoke.mjs --release-file <fresh-exclusive-file>` ran from the repository root through installed Node **24.22.0** and the existing tsx **4.23.12** loader. Exit **1**, measured wall duration **0.552658042 seconds**, launcher PID **82172**. No package manager was used. The existing headless-shell binary was executable; all **250 existing pins matched before and after** without regeneration.

### Reviewed code and executable hashes (SHA-256)

Paths are relative to `.dev/full-unit-browser-ownership-6c28af86-df5c-4dd8-80ab-66e0ac891a93/` unless stated otherwise.

| File | SHA-256 |
| --- | --- |
| `native-smoke.mjs` | `d316ad818c2d8a7b661734d10c13313b8e2e6c4fd2e0e2856b82b782b03191a9` |
| `runtime.mjs` | `bd6371fd64e79ee38a81cef16e0afbb1838449f026547ee768d94529372024fd` |
| `pins.json` | `bec21f6846336b5c33baf1f17a5b0dd0a5830fe245246401843cb847176b3e79` |
| `pins.mjs` | `001a23b4cd6c8794173bbfdde1c3018e96304cf39b5a16559aa3ce91b6dc5d44` |
| `isolated-e2e-lifecycle.ts` (also matches original helper) | `ec3a57a7b9dcb72e7b7e98db4a1ba82120b249c02308a36fbb45f7137ecea438` |
| `isolated-e2e-transport.ts` (also matches original helper) | `67ed25098de204fab647d90ecf264fd69d006565ac65e3db9aa535238f28a7bf` |
| Installed Playwright Core `lib/coreBundle.js` | `9393fa79e1c67c74edc26b610d65a4f7ed73d345a762465cc88340a33a2454ac` |
| Installed Node `24.22.0/bin/node` | `b468fb9c67427c9d3aec07ee1105e63020923a631a9a2a00beb71a7ba3768bfd` |
| Installed tsx `dist/loader.mjs` | `49fb46730ddeb226ac4fa9fb990d3573ac8f18fa4de02f1bf723c61d715710c2` |
| Existing `chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/chrome-headless-shell` | `a0bfe7b4da4787b66058477d696cd1d09065d25f06a548947722b9af77ee8282` |

### Release and environment

Before invocation, neither consumed receipt nor lifecycle journal nor any of the five `smoke-*` runtime directories existed. A new exclusive owner-only release was created immediately before execution with ID `6c28af86-df5c-4dd8-80ab-66e0ac891a93`, `authorizeOneNativeSmoke: true`, `authorizeOneFullSuite: false`, the exact reviewed smoke SHA, and recent UTC `issuedAt`. The smoke consumed its exclusive receipt. This authorization is spent.

The launcher used `/usr/bin/env -i`, explicit minimal PATH, private HOME/TMPDIR/XDG directories, CI, `TSX_DISABLE_CACHE=1`, the existing browser-cache location, and browser-download disable. No inherited admin/DB/auth/provider credentials, DEBUG, PWDEBUG or NODE_OPTIONS were forwarded. The unchanged smoke additionally filters Chrome's environment. Standard input was closed; stdout/stderr were captured privately, not printed. No raw WS capability, environment dump, or error log is included here.

### Actual safe phase journal

All rows carry the release ID above. The complete recorded phase sequence was:

1. `browser-starting`, **slot 0**.
2. `cleanup-starting`.

There is **no `browser-registered` row and therefore no journaled owned browser PID**. There are no `native-proven`, `smoke-page-complete`, `client-closed`, `native-closed`, `runtime-proven`, or `smoke-complete` rows. The captured stderr contains the known fixed cleanup failure message: “Not all owned runtime groups/handles proved stopped; preserve DBs and workspace.” Raw stderr remains private (903 bytes); stdout is empty. The final cleanup exception does not establish the underlying startup failure cause.

### Closure proof, residuals, and limitations

- Exact journaled unresolved owner: **browser startup slot 0; PID unregistered/unknown**. Launcher PID 82172 is not evidence of a browser PID or a Chrome process-group ID.
- Browser API closure: **not proved**.
- Separate Chrome process-group termination: **not proved**; no safe journaled browser PID existed for an owned negative-PID check. No PID was guessed and no broad process search/kill was used.
- Owned-browser `lsof`: **not performed**, because no journaled browser PID was available. No absence-of-listener claim is made; no lsof result can substitute for the missing native latches.
- Native HTTP close and **all** accepted/upgraded socket close events: **not proved**; `native-closed` is absent.
- Startup certainty: **not proved**; the reserved slot never reached recorded registration. A short launcher exit does not prove no browser/partial native resources were created or survived.
- Context/page/about:blank success: **not established**; no page-complete record exists. The reviewed script has no app/DB navigation path, but success through its intended browser flow is not claimed.
- All evidence and private runtime directories were retained. No additional cleanup, signal, retry, installation, dependency repair, or code modification was attempted.

### Preserved release resources

Artifact base: `.dev/full-unit-browser-ownership-6c28af86-df5c-4dd8-80ab-66e0ac891a93/`.

- `native-attempt-kle5_ifm/release.json` — fresh exclusive, now spent release.
- `native-attempt-kle5_ifm/result.json` — actual exit, duration, safe journal and metadata comparison.
- `native-attempt-kle5_ifm/stdout.private.log`, `stderr.private.log` — owner-only raw captures; do not disclose.
- `native-attempt-kle5_ifm/metadata-before.json`, `metadata-after.json`.
- `native-attempt-kle5_ifm/{home,tmp,cache,config,data}/` — private launcher directories.
- `native-smoke-consumed.json`, `native-smoke-lifecycle.ndjson` — retained receipt and fsynced safe phases.
- `smoke-{home,tmp,cache,config,data}/` — retained private runtime directories, including any partial-startup evidence.

### Selected current metadata only

Immediately before and after this attempt, SHA-256, size, mtime (nanoseconds), inode and mode were compared for current `package.json`, `pnpm-lock.yaml`, `vite.config.ts`, `svelte.config.js`, `tsconfig.json`, original lifecycle/transport helpers, the original unexecuted `full-unit-browser-ownership.md` report, and private `native-smoke.mjs`, `runtime.mjs`, `pins.json`, `pins.mjs`, `driver.mjs`. **No selected metadata changed.** Both comparisons record absence if a selected path is absent. This is a limited current before/after observation, **not historical root integrity, full source inventory, or certification of concurrent writers' files**. All 250 pinned paths were separately rehashed after execution and still matched.

### Scope remains closed

No source snapshot/stage, SQL/admin connection/CREATE/migration/drop, Vitest collection/run, compile/sync/build, app/Wrangler/auth/root-5184 browser, provider, Docker, E2E, download/install, source/config code edit, or commit was performed. The original unexecuted-template report and core ledgers were not modified. The intentionally blocked full-template Vitest-fork policy remains untouched. No automatic full run was wired; this failed smoke grants no further permission. Any investigation or additional execution requires separate direction, with unresolved resources preserved.
