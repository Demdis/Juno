# Combined remediation review inputs — not execution approval

## Released scope

The bounded private-preparation remediation remains unchanged from its prior release:

- Private source copy and config writes precede owned, sequential direct-Node SvelteKit sync,
  direct-Node Paraglide compilation, and the test-mode Vite build. The current no-install candidate
  below supersedes the earlier pnpm preparation proposal; it has not been executed.
- Preparation/build use filtered env and fake pre-DB credentials in both environment URLs and private
  Wrangler Hyperdrive bindings. Runtime configuration and source/native/cleanup boundaries are unchanged.
- Two focused guards cover order, ownership, private cwd and fake env/bindings.

The additional style-only change is eight lines in `eslint.config.js`: an exact-file flat-config
override for `scripts/isolated-e2e-runtime-guard.cjs`, with CommonJS source type and
`@typescript-eslint/no-require-imports: off`. Its comment explains that Node's
`NODE_OPTIONS --require` preload must install CommonJS guards synchronously. No ignore or global
rule suppression was added; every other applicable lint rule remains active.

## Coordinator-authorized formatting candidate

The coordinator explicitly superseded the byte freeze **only for the nine owned harness files**
listed below and authorized Prettier-only formatting before renewed review. Exactly those nine
implementation files were passed to `prettier --write`; no behavior or assertion edits were made.

The CJS preload bytes now legitimately differ from the original review; the old byte-preservation
claim applies only to the preceding lint-only stage. Its normalized AST fingerprint is unchanged.
The targeted ESLint config and the private-preparation sequence above are unchanged.

## Formatting proof and checks — NOT an all-green release

Before/after fingerprints were captured using the same installed TypeScript parser for both TS and
CJS (JS ScriptKind for CJS). The fingerprint includes node kinds, ordered children, identifiers,
literal values, unary operator kinds, type-only flags and declaration-kind flags. Positions/trivia
and redundant expression/type parentheses are normalized away. This is structural evidence, not a
formal whole-program semantic proof. **9/9 fingerprints match**.

Evidence:

- `.dev/e2e-format-fingerprint.cjs` — reproducible structural fingerprint implementation.
- `.dev/e2e-format-before.json` and `.dev/e2e-format-after.json` — byte and AST hashes.
- `.dev/e2e-format-check-results.json` — actual guard/static-check outputs and exit codes.

Safe checks after formatting:

- Scoped ESLint on config, CJS, all harness TS, isolated-env and Playwright config: **PASS**, exit 0.
- Standalone TypeScript on the same TS scope as the prior preparation release: **PASS**, exit 0.
- Broad scoped Prettier check (including all nine, ESLint config and Playwright config):
  **PASS**, exit 0. The prior nine formatting warnings are resolved.
- Whitespace diff checks including untracked files: **PASS**, all nine clean.
- Safe guards: **31 passed, 2 failed, 0 skipped**, exit 1. Formatting broke two whitespace-sensitive
  source matchers:
  - `fresh build is always optimized NODE_ENV production with MODE test and private inputs`,
    assertion at `scripts/verify-isolated-e2e.guard-test.ts:77`.
  - `private preparation is sequential, owned, and precedes build proof and CREATE`,
    assertion at line 119:
    `Missing or out-of-order step: await writeFile(resolve(workspace, 'wrangler.jsonc')`.

At that formatting-only stage, safety assertions were **not changed** to hide these failures. All
nine AST fingerprints matched, including the guard file. The **31 passed / 2 failed** result above
is preserved as historical evidence, not the current guard result. No retry, skip, timeout change or
behavioral workaround was used. The coordinator subsequently authorized the test-only repair below.

Exactly nine candidate manifest entries changed in this formatting stage; the remaining 23 entries
match the previous candidate, including SDK/dependency pin, original hardcoded Playwright gate,
ESLint config, production app input, placement tests and execution-history document. Prior preparation
evidence at `.dev/isolated-e2e-preparation-remediation-evidence.md` is historical.

## Authorized test-only matcher repair — current bounded delta

Only `scripts/verify-isolated-e2e.guard-test.ts` changed among the 32 candidate inputs during this
repair. All 31 other inputs remain byte-identical, including every actual app/runtime/harness behavior
file, the CJS preload, SDK/dependency pin, targeted ESLint config and six placement tests.

The two fragile guards now use exact TypeScript AST-leaf token sequences with original source
positions for ordering. Token kind and identifier/decoded string-template literal values are retained;
trivia and formatting-only trailing commas are ignored. Literal contents, including protocol strings
and SQL text, are not whitespace-stripped. SQL CREATE and ownership markers match actual complete
call/tagged-template syntax, not comments. Every required fragment must exist explicitly before an
ordering comparison; a missing fragment cannot pass via a negative index.

All original protections remain: private copy/config/prep/build/receipt/CREATE/marker ordering,
private workspace cwd and no root cwd/generated path, preparationEnv and fake config bindings,
owned command launcher and arguments, child exit then group finish, nonzero/abort rejection,
launch-slot reservation before spawn, and actual PID registration.

Three additional tests prove trivia/decoded-literal matching and reject mutations that remove,
comment out or reorder sync/compile/build/receipt/CREATE; comment out owner-table SQL; change
cwd/env/fake bindings; use unowned launch or wrong commandEnv; omit exit/finish or PID registration;
reverse exit/finish; or introduce root generated paths. Protocol-string content changes and
comment/string/identifier-prefix impostors also fail.

Matcher-repair stage verification (historical):

- All safe guards: **36 passed, 0 failed, 0 skipped**, exit 0 (33 existing, including both repaired
  tests, plus three new negative/helper tests).
- Scoped CJS + all harness TS/config ESLint: **PASS**, exit 0.
- Focused standalone TypeScript: **PASS**, exit 0.
- Scoped Prettier: **PASS**, exit 0.
- Whitespace and 32-path scope/hash checks: **PASS**; only the guard file differs from the preceding
  formatted candidate. An initial development check exposed an incomplete `async` token fragment,
  then standalone TypeScript caught an assertion overload; both were fixed test-only before the final
  passing checks. No production code or safety assertion was weakened.

Evidence: `.dev/e2e-guard-repair.diff`, `.dev/e2e-guard-before-repair.ts`, and
`.dev/e2e-guard-repair-evidence.md`. The format-stage evidence above remains historical.

**CF42 diagnosis retained from the matcher-repair stage.** The complete report was read at
`docs/reviews/2026-10-17/working/cloudflare-runtime-verification.md`. Read-only diagnosis proves pnpm
11.21.0 defaults `verify-deps-before-run` to `install`; both run and exec can automatically install
before the requested command. Private absolute-workspace/store metadata mismatch explains the
586-dependency install/postinstall event. Root use is not inherently safe either. **No further pnpm
commands, even at root, are permitted here**; future checks must use existing direct Node CLI entries.

CF42 also proves a shared `.pnpm-workspace-state-v1.json` metadata write-through path. Treat root
metadata as touched; no prehash exists. Package/lock and seven CLI entry comparisons matched, but
neither this task nor the report establishes that root node_modules was untouched. No metadata
restoration is attempted. Root pnpm guard/static commands above are actual historical commands,
not evidence of a guaranteed no-install contract.

This task did not reproduce the install, guess flags, invoke private pnpm, or change the preparation
launcher. At that stage, the reported direct-Node SvelteKit/Paraglide remedy was not implemented or executed.
The coordinator subsequently authorized the current implementation below, still without execution.
Green safe guards do not establish safe private pnpm behavior.

## Authorized no-install remedy — current candidate, not execution approval

The coordinator authorized this bounded remedy after CF42's proven diagnosis. The actual production
app, placement tests, lifecycle/native transport implementation and CJS runtime guard were not edited.
Changed implementation paths are runner, workspace helper and the two focused guard files.

### Direct preparation and resolver

The runner's existing owned `command()` launcher now receives exactly:

1. `[process.execPath, root/node_modules/@sveltejs/kit/svelte-kit.js, 'sync']`
2. `[process.execPath, root/node_modules/@inlang/paraglide-js/bin/run.js,`
   `'compile', '--project', './project.inlang', '--outdir', './src/lib/paraglide',`
   `'--emit-ts-declarations', '--strategy', 'cookie', 'preferredLanguage', 'baseLocale']`

These match the actual installed bin metadata and root locale script. A read-only preflight verifies
both bin mappings, the exact locale script, tsx's default loader export and existing regular
Node/CLI/loader files **before run side effects**. Missing files STOP, never download. The resolver
permits the current absolute Node executable only for those exact two argv arrays; it rejects
pnpm/npm/npx/yarn/vp/corepack names and paths, arbitrary Node scripts/flags and unknown commands.
The existing Vite/Drizzle/Playwright root `.bin` paths and Wrangler/host launch semantics are retained.

Source copy -> package layout -> private config -> sync -> locale compile -> Vite -> source check ->
build receipt -> CREATE/markers remains enforced by exact lexical guards. Each prep retains the
same private cwd, filtered fake pre-DB env, ownership registration, child-exit/group-finish checks
and cleanup conjunction. No runtime HTTP/process-safety code was changed.

### Real private dependency containers

The whole-root-node_modules link is replaced by a real private directory and real scoped containers.
Only validated declared package names are linked to installed package directories inside root
node_modules, either directly at the declared package path or under the expected
`.pnpm/<nonhidden-store-entry>/node_modules/<package>` layout; identity-matching regular manifests
are required. Unexpected hidden targets (such as `.cache/<package>`) fail closed. No all-entry enumeration,
dotentries, hidden scoped metadata, `.bin`, cache or package-manager metadata links are used.
Linked scope containers, root node_modules links, escaped targets, invalid names, identity mismatch,
manifest symlinks and preexisting private layouts fail closed.

Pure temporary fixtures prove named/scoped imports work and that writing private root/scoped
metadata cannot change root fixture metadata. Package links still reference installed package
contents, so this is **not** a read-only OS sandbox, transitive-file fingerprint proof or promise that
arbitrary third-party tools cannot write inside their own installed package. No real package tree was
repaired or installed. CF42's prior shared-metadata incident remains disclosed.

### Current safe verification

All checks used existing direct Node/tsx/ESLint/TypeScript/Prettier CLI entries, never a package manager.

- Safe guards: **41 passed, 0 failed, 0 skipped**, exit 0: all 36 prior tests plus three
  CLI/resolver/preflight cases and two dependency-layout fixture cases.
- Scoped ESLint (including CJS and all harness TS/config): **PASS**, exit 0.
- Focused standalone TypeScript: **PASS**, exit 0.
- Scoped Prettier and whitespace checks: **PASS**.
- Prior 31/2 format-stage and initial first-run failure evidence remain unchanged/historical.
- Actual source diff artifacts: `.dev/no-install-diffs/scripts/` (runner, workspace helper,
  verify guard and native guard); snapshots at `.dev/no-install-before/scripts/`.
- Check/release evidence: `.dev/e2e-no-install-remediation-evidence.md`.

No real sync, locale compile, app build, DB, browser, app server or second E2E execution occurred.
Real private compilation, adapter/import/cache behavior, runtime bindings/Hyperdrive and OS/browser
closure remain unverified. Green unit/static checks do not substitute for those observations.

### New outer command — future authorization required

From `/Users/beowulf/code/demdis/juno`, the only proposed next strict execution entry is:

```sh
JUNO_E2E_EXECUTION_APPROVED=independent-safety-review-complete \
JUNO_E2E_COORDINATOR_AUTHORIZED=fresh-local-e2e-approved \
/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node \
  --import /Users/beowulf/code/demdis/juno/node_modules/tsx/dist/loader.mjs \
  scripts/verify-isolated-e2e.ts
```

The loader is Node's option, not a script argument; extra script args remain forbidden. The Node
binary and tsx package export/loader were verified read-only and fingerprinted below. The ordinary
package script is unchanged but **must not be used for strict verification**. This document is not
renewed independent approval or second-run authorization; both are still required for this combined
prep + targeted CJS lint config + formatting + matcher repair + no-install delta.

## Execution status and review handoff

The first E2E attempt remains **exit 1, 0/19 tests executed, no databases created, private workspace
removed**, failing during Vite config loading before build completion. Its history at
`docs/reviews/2026-10-17/working/isolated-e2e-execution.md` is unchanged.

No preparation, app build, DB, app server, browser, E2E or second execution occurred for either
remediation. Only safe guards (including tiny native HTTP unit fixtures) and static checks ran.
No commits. The combined prep + targeted lint config + format + test-only repair + no-install remedy
is released as an explicitly **unapproved candidate for fresh independent review**, not execution.
The parent must commission renewed review of the whole current delta and separately authorize any
second single run. No review is commissioned automatically by this handoff.

## Current SHA-256 review inputs

This is an **unapproved candidate review-input snapshot, not a replacement approval or hash bypass**.
It includes the original 30 paths, ESLint config, unchanged execution history, current absolute Node
binary and installed CLI/package/tsx loader inputs (50 entries total). It does not fingerprint every
transitive dependency. The original independent review and hardcoded dependency gate are unmodified.

```text
0b4faad534104662a38f5df562623cba609c37244db1c80b9c9dde45664f7d78  AGENTS.md
cad1ff636b204b9ce77ad3f9e2512be694ef6b6a3933d8962a95c7b4953e1f35  docs/development.md
cdd09dd094da5d72794beaf121cbb8d90dccc3668a73288d1f7135bdb603ab73  drizzle.control.config.ts
70a913e468a0bb82bc464306a4dd94d7607e19da243ee62394d290d09badbe05  drizzle.organization.config.ts
a069e8b197e6e2d75fd2134009bdebd4906193c1371e80009b5d2f1ee243b1a7  fixtures/control/development-conversation.sql
1d89806c895bc48e28e84fdc74b9beea5f7aa58d3c9a058cba36f1cc5219a3f6  fixtures/organization/development-conversation.sql
ba35371a65c42c501225898a42e908a618141c2e785663be57249fb27597aaa9  fixtures/organization/e2e-conversation-embeds.sql
9393fa79e1c67c74edc26b610d65a4f7ed73d345a762465cc88340a33a2454ac  node_modules/.pnpm/playwright-core@1.62.1/node_modules/playwright-core/lib/coreBundle.js
fd527b1c174dc8b11a41874ce123ccd7065ef48671a603e1b9b62ba9d90dda79  package.json
93bd85f48ff07d99df20a73c041aa427572adbb8b4967009dcf9bb836c2848b2  playwright.config.ts
854da65efc9db7a9fe3b9fd9d1113e32bdcf4be6988577126b5bd65a5d5b80a9  pnpm-lock.yaml
67289bb07d7bf3bf655fc408ffcfae42783d3aa682ed3e6de49b7fb47e25cc8d  scripts/isolated-e2e-lifecycle.guard-test.ts
ec3a57a7b9dcb72e7b7e98db4a1ba82120b249c02308a36fbb45f7137ecea438  scripts/isolated-e2e-lifecycle.ts
337614107dbcfcba29e8204ec7dc4e2f322678cfd2a2bef95fa73a6d9a0d9cde  scripts/isolated-e2e-native.guard-test.ts
70aab74425619a223f83cdffebb0cea740abb18282baf2b748d10ee335961f75  scripts/isolated-e2e-runtime-guard.cjs
67ed25098de204fab647d90ecf264fd69d006565ac65e3db9aa535238f28a7bf  scripts/isolated-e2e-transport.ts
c719ee312753d5550be7b586cbf4c1fc7ded587ea79060f46d770b14e1a919c7  scripts/isolated-e2e-workspace.ts
97fd0ea695be14e42918e0fec82aea1a214dae499dca7e013cd8abbf8c7dd074  scripts/verify-isolated-e2e.guard-test.ts
17ab6f19a472f15590a7f7864c03c8f31d5067c43cd4e8adf90d91fce0766440  scripts/verify-isolated-e2e.md
916a0797e6982d26aa02e47c590647121f7c74576480ad019027813b1dc1de57  scripts/verify-isolated-e2e.ts
3d3fb2c839528ffc027f1d5b2e9c9a006ef5a7bfa2a9450fda09af30a41fb703  src/lib/sentry.ts
7d702ffd3ef267e66856851e84948e13e6876bb3d629be160409985a83652084  tests/e2e/auth.e2e.ts
34904240fd6967ada65746641a0601bd980b1329d9023464bd31c47263df0ee0  tests/e2e/conversation-embed.e2e.ts
7c6461e2e1ee0e37319e0beb75d560cb6193c00d5ec2ac183b7fd3c3766b99dc  tests/e2e/conversation-placement.e2e.ts
7e34062840a76c9319fc77b4cb4a61a77f231d74800001caff6f55828f97f129  tests/e2e/embed-host-server.ts
0a49a022808a4d5141f16163eae16074629f842dd5911962df2a9b883a8d004b  tests/e2e/global-setup.ts
774dc5cbc48498e9387b982ec192366a3f3139291e3f9514b9686dbf19d5dae8  tests/e2e/home.e2e.ts
82d7c34386ce485b142d6e2635b20684dfa36017c16b43cd79358f3fdfdd8ac4  tests/e2e/isolated-env.ts
658129d5addc351bd2bb2c947925a73c3e65c3fa3e418e82e88422d992551a60  vite.config.ts
293b0953ba101bc166dacb2566d6722406d21955651d13c0a96ea12f28aa9b0e  wrangler.jsonc
f981cc79c37b89de335379642c04ff2f0ea95cc4ec5121f6e7e7c3cf55ac4de6  eslint.config.js
b990633568e4166c58bc5609d5c8572bcdc8da7fd03daefeca6fba5f1f3a519b  docs/reviews/2026-10-17/working/isolated-e2e-execution.md
b468fb9c67427c9d3aec07ee1105e63020923a631a9a2a00beb71a7ba3768bfd  /Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node
8ba83f64a5b1b99b54d93060de93dc17e8b5c215b139838d34940da191783f46  node_modules/@sveltejs/kit/package.json
9d2634a3aee36b0fa55994afe3bb143443f78fd4572d4e673962f1f9551689df  node_modules/@sveltejs/kit/svelte-kit.js
a3f83d312b3a4205754ae8fab33fbb67008f8024d2c0703a8daabf708391acbc  node_modules/@inlang/paraglide-js/package.json
2239f1d676e39c535982e82ac7c56d735e8b8d5b229dd060f547f848441d2975  node_modules/@inlang/paraglide-js/bin/run.js
96aee9fd252d0cc31f3c01468250961f5b338c797bc208700d7db926450c7659  node_modules/tsx/package.json
49fb46730ddeb226ac4fa9fb990d3573ac8f18fa4de02f1bf723c61d715710c2  node_modules/tsx/dist/loader.mjs
d92491ae4f3ac480996832aae0df1fa7d734e6fc2202a90f02ab3c1121643e71  node_modules/.bin/vite
6ec72418ee3eec493fed209010588f559e5e4e2bcce1d1da7381de65ad587a7e  node_modules/.bin/drizzle-kit
56e89ddfe5af1230c925942a30083f8a1077962e668e1c33b0785ab8c5caf7f5  node_modules/.bin/playwright
3baf6fb19ca2a2da0b739d984620e2c9d4aeba83d5ac68da9bacfb37d43afd61  node_modules/vite/package.json
fa03478846d229651a3c6aa64833ba2c6cbf580a798b92bd8f47c7480bafb5d8  node_modules/vite/bin/vite.js
c258e6134d938d6d718448274fd3e89ed9c05aeca7bb6bc7df22c89d943615c8  node_modules/drizzle-kit/package.json
44f5420e63c88e13e750f5233878b054e262c3223bd94eabf6ac05b2ae77abd7  node_modules/drizzle-kit/bin.cjs
ca170ec143a88ed3043ac953eb3b2377b2b97304104f4e1e23316684ce2c35af  node_modules/playwright/package.json
5e79302a6aad7d835d92d5ae6b4244c91cf61b28e94d7917279090e6c231f7a1  node_modules/playwright/cli.js
84d3d3f08e44bfbb2a9950cd1376d8312b9d7047635a910f04bbfaeaf44548d9  node_modules/wrangler/package.json
54f9ac65c8136f81ee4695844be67c37d543b40f3f6486f4234e2dce92b14a7d  node_modules/wrangler/wrangler-dist/cli.js
```


## Worker-entry remediation — CURRENT UNAPPROVED candidate, no third execution

The second attempt actually occurred and consumed its permission; earlier “not executed” statements
above describe preceding historical stages only. Read `isolated-e2e-execution.md` SECOND ATTEMPT and
`e2e-worker-entry-remediation.md` for the failure, bounded code delta and current safe verification.
No original approval/history is overwritten. This snapshot is NOT approval or a hash-gate bypass.
Fresh independent review plus separate explicit ONE-third-attempt authorization are required after
both owners release. No sync/compile/build/Wrangler/DB/browser/E2E/install/provider/commit ran here.

Current safe result: all 41 previous guards plus one actual-generated-wrapper fake module-graph
fixture = **42 pass / 0 fail / 0 skipped**; direct scoped TypeScript, ESLint and Prettier pass.
Fake fixture is not actual runtime binding proof. Archived pre-edit runner/guards/README and hashes:
`.dev/worker-entry-remediation-before/`.

The following **51** entries were recomputed from CURRENT inputs: approved review's 50 paths plus
new pure `scripts/isolated-e2e-worker-entry.ts`. Exactly three prior entries differ: runner,
focused guard and execution history (expected post-run append, not edited by this remedy).
All other 47 prior inputs match that historical approval. The new helper retains the generated
binding proof verbatim except original-compiled-path default import and named re-export. Lifecycle,
native/socket, process AND cleanup, cache/package metadata, UUID/CREATE/drop and no-PM guards remain.
This critical manifest is bounded, not a full application/transitive-dependency fingerprint.

```text
0b4faad534104662a38f5df562623cba609c37244db1c80b9c9dde45664f7d78  AGENTS.md
cad1ff636b204b9ce77ad3f9e2512be694ef6b6a3933d8962a95c7b4953e1f35  docs/development.md
cdd09dd094da5d72794beaf121cbb8d90dccc3668a73288d1f7135bdb603ab73  drizzle.control.config.ts
70a913e468a0bb82bc464306a4dd94d7607e19da243ee62394d290d09badbe05  drizzle.organization.config.ts
a069e8b197e6e2d75fd2134009bdebd4906193c1371e80009b5d2f1ee243b1a7  fixtures/control/development-conversation.sql
1d89806c895bc48e28e84fdc74b9beea5f7aa58d3c9a058cba36f1cc5219a3f6  fixtures/organization/development-conversation.sql
ba35371a65c42c501225898a42e908a618141c2e785663be57249fb27597aaa9  fixtures/organization/e2e-conversation-embeds.sql
9393fa79e1c67c74edc26b610d65a4f7ed73d345a762465cc88340a33a2454ac  node_modules/.pnpm/playwright-core@1.62.1/node_modules/playwright-core/lib/coreBundle.js
fd527b1c174dc8b11a41874ce123ccd7065ef48671a603e1b9b62ba9d90dda79  package.json
93bd85f48ff07d99df20a73c041aa427572adbb8b4967009dcf9bb836c2848b2  playwright.config.ts
854da65efc9db7a9fe3b9fd9d1113e32bdcf4be6988577126b5bd65a5d5b80a9  pnpm-lock.yaml
67289bb07d7bf3bf655fc408ffcfae42783d3aa682ed3e6de49b7fb47e25cc8d  scripts/isolated-e2e-lifecycle.guard-test.ts
ec3a57a7b9dcb72e7b7e98db4a1ba82120b249c02308a36fbb45f7137ecea438  scripts/isolated-e2e-lifecycle.ts
337614107dbcfcba29e8204ec7dc4e2f322678cfd2a2bef95fa73a6d9a0d9cde  scripts/isolated-e2e-native.guard-test.ts
70aab74425619a223f83cdffebb0cea740abb18282baf2b748d10ee335961f75  scripts/isolated-e2e-runtime-guard.cjs
67ed25098de204fab647d90ecf264fd69d006565ac65e3db9aa535238f28a7bf  scripts/isolated-e2e-transport.ts
c719ee312753d5550be7b586cbf4c1fc7ded587ea79060f46d770b14e1a919c7  scripts/isolated-e2e-workspace.ts
8009c1aaee2dad2d4810e2200ae958b4fa0a2fd8c61d6406a4b8daa25d260f81  scripts/verify-isolated-e2e.guard-test.ts
17ab6f19a472f15590a7f7864c03c8f31d5067c43cd4e8adf90d91fce0766440  scripts/verify-isolated-e2e.md
ffc9ffa11ee1dfc979cad3fb7626ccdb058a8d6f3a74ce1fb9858657d97bbd4a  scripts/verify-isolated-e2e.ts
3d3fb2c839528ffc027f1d5b2e9c9a006ef5a7bfa2a9450fda09af30a41fb703  src/lib/sentry.ts
7d702ffd3ef267e66856851e84948e13e6876bb3d629be160409985a83652084  tests/e2e/auth.e2e.ts
34904240fd6967ada65746641a0601bd980b1329d9023464bd31c47263df0ee0  tests/e2e/conversation-embed.e2e.ts
7c6461e2e1ee0e37319e0beb75d560cb6193c00d5ec2ac183b7fd3c3766b99dc  tests/e2e/conversation-placement.e2e.ts
7e34062840a76c9319fc77b4cb4a61a77f231d74800001caff6f55828f97f129  tests/e2e/embed-host-server.ts
0a49a022808a4d5141f16163eae16074629f842dd5911962df2a9b883a8d004b  tests/e2e/global-setup.ts
774dc5cbc48498e9387b982ec192366a3f3139291e3f9514b9686dbf19d5dae8  tests/e2e/home.e2e.ts
82d7c34386ce485b142d6e2635b20684dfa36017c16b43cd79358f3fdfdd8ac4  tests/e2e/isolated-env.ts
658129d5addc351bd2bb2c947925a73c3e65c3fa3e418e82e88422d992551a60  vite.config.ts
293b0953ba101bc166dacb2566d6722406d21955651d13c0a96ea12f28aa9b0e  wrangler.jsonc
f981cc79c37b89de335379642c04ff2f0ea95cc4ec5121f6e7e7c3cf55ac4de6  eslint.config.js
687c6d9d5512c133dc38bcfbadd073adb841fc89059e8347294b7f7df56cc45b  docs/reviews/2026-10-17/working/isolated-e2e-execution.md
b468fb9c67427c9d3aec07ee1105e63020923a631a9a2a00beb71a7ba3768bfd  /Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node
8ba83f64a5b1b99b54d93060de93dc17e8b5c215b139838d34940da191783f46  node_modules/@sveltejs/kit/package.json
9d2634a3aee36b0fa55994afe3bb143443f78fd4572d4e673962f1f9551689df  node_modules/@sveltejs/kit/svelte-kit.js
a3f83d312b3a4205754ae8fab33fbb67008f8024d2c0703a8daabf708391acbc  node_modules/@inlang/paraglide-js/package.json
2239f1d676e39c535982e82ac7c56d735e8b8d5b229dd060f547f848441d2975  node_modules/@inlang/paraglide-js/bin/run.js
96aee9fd252d0cc31f3c01468250961f5b338c797bc208700d7db926450c7659  node_modules/tsx/package.json
49fb46730ddeb226ac4fa9fb990d3573ac8f18fa4de02f1bf723c61d715710c2  node_modules/tsx/dist/loader.mjs
d92491ae4f3ac480996832aae0df1fa7d734e6fc2202a90f02ab3c1121643e71  node_modules/.bin/vite
6ec72418ee3eec493fed209010588f559e5e4e2bcce1d1da7381de65ad587a7e  node_modules/.bin/drizzle-kit
56e89ddfe5af1230c925942a30083f8a1077962e668e1c33b0785ab8c5caf7f5  node_modules/.bin/playwright
3baf6fb19ca2a2da0b739d984620e2c9d4aeba83d5ac68da9bacfb37d43afd61  node_modules/vite/package.json
fa03478846d229651a3c6aa64833ba2c6cbf580a798b92bd8f47c7480bafb5d8  node_modules/vite/bin/vite.js
c258e6134d938d6d718448274fd3e89ed9c05aeca7bb6bc7df22c89d943615c8  node_modules/drizzle-kit/package.json
44f5420e63c88e13e750f5233878b054e262c3223bd94eabf6ac05b2ae77abd7  node_modules/drizzle-kit/bin.cjs
ca170ec143a88ed3043ac953eb3b2377b2b97304104f4e1e23316684ce2c35af  node_modules/playwright/package.json
5e79302a6aad7d835d92d5ae6b4244c91cf61b28e94d7917279090e6c231f7a1  node_modules/playwright/cli.js
84d3d3f08e44bfbb2a9950cd1376d8312b9d7047635a910f04bbfaeaf44548d9  node_modules/wrangler/package.json
54f9ac65c8136f81ee4695844be67c37d543b40f3f6486f4234e2dce92b14a7d  node_modules/wrangler/wrangler-dist/cli.js
a2d62f4d6807cfcf807584d72a80749d05181a364769c1bc5dec8939ae9748aa  scripts/isolated-e2e-worker-entry.ts
```

## Audit09 durable-evidence addition — CURRENT 52-entry UNAPPROVED candidate

This supersedes ONLY the preceding 51-entry worker-only candidate, not an independent approval.
Read `e2e-worker-entry-remediation.md` Audit09 addition for the complete evidence schema and failure
semantics. The second attempt's five retained files lack exact run/DB/process identities; that
historical gap remains disclosed and no retrospective identity/OID/native-runtime claim is made.

Current code adds `scripts/isolated-e2e-evidence.ts` and bounded runner instrumentation. Its private,
exclusive, nonsecret fsynced JSONL journal lives under ignored `.dev/e2e-evidence-<runId>/`, OUTSIDE
the removed run directory. It persists planned run/two DB identities before CREATE; successful
creation (OIDs explicitly not tracked); allowlisted labels/actual registered PID/PGID; phases;
existing cleanup-AND outcome; truthful not-launched/unproven/closed native state; exact-owned drop
outcomes and parameterized exact-name catalog absence results. No argv/env/DSN/token/endpoint/error
context is serialized. Logging never substitutes for closure proof; cleanup-entry journal failure
still attempts existing runtime closure, then withholds drops/removal. Lifecycle/native APIs unchanged.

Safe verification with existing direct Node CLIs: **44 pass / 0 fail / 0 skipped** (41 prior guards,
one fake module graph, two journal ordering/redaction/failure-retention guards), scoped TypeScript,
ESLint and Prettier PASS. No real SQL/catalog query, CREATE/drop, preparation/build, Wrangler, app,
browser, E2E, provider, install or commit ran. Separate read-only auditor's superset catalog count is
outside this remedy and no result is claimed. Native/browser runtime proof remains absent.

All **52** current entries below were recomputed: original approved 50 paths plus the two new helpers.
Exactly three old inputs differ (runner, focused guard, previously appended execution history);
47 remain matching. Both helper implementations require fresh independent review, followed by
explicit ONE-third-attempt authorization after both owners release. No execution is authorized here.

```text
0b4faad534104662a38f5df562623cba609c37244db1c80b9c9dde45664f7d78  AGENTS.md
cad1ff636b204b9ce77ad3f9e2512be694ef6b6a3933d8962a95c7b4953e1f35  docs/development.md
cdd09dd094da5d72794beaf121cbb8d90dccc3668a73288d1f7135bdb603ab73  drizzle.control.config.ts
70a913e468a0bb82bc464306a4dd94d7607e19da243ee62394d290d09badbe05  drizzle.organization.config.ts
a069e8b197e6e2d75fd2134009bdebd4906193c1371e80009b5d2f1ee243b1a7  fixtures/control/development-conversation.sql
1d89806c895bc48e28e84fdc74b9beea5f7aa58d3c9a058cba36f1cc5219a3f6  fixtures/organization/development-conversation.sql
ba35371a65c42c501225898a42e908a618141c2e785663be57249fb27597aaa9  fixtures/organization/e2e-conversation-embeds.sql
9393fa79e1c67c74edc26b610d65a4f7ed73d345a762465cc88340a33a2454ac  node_modules/.pnpm/playwright-core@1.62.1/node_modules/playwright-core/lib/coreBundle.js
fd527b1c174dc8b11a41874ce123ccd7065ef48671a603e1b9b62ba9d90dda79  package.json
93bd85f48ff07d99df20a73c041aa427572adbb8b4967009dcf9bb836c2848b2  playwright.config.ts
854da65efc9db7a9fe3b9fd9d1113e32bdcf4be6988577126b5bd65a5d5b80a9  pnpm-lock.yaml
67289bb07d7bf3bf655fc408ffcfae42783d3aa682ed3e6de49b7fb47e25cc8d  scripts/isolated-e2e-lifecycle.guard-test.ts
ec3a57a7b9dcb72e7b7e98db4a1ba82120b249c02308a36fbb45f7137ecea438  scripts/isolated-e2e-lifecycle.ts
337614107dbcfcba29e8204ec7dc4e2f322678cfd2a2bef95fa73a6d9a0d9cde  scripts/isolated-e2e-native.guard-test.ts
70aab74425619a223f83cdffebb0cea740abb18282baf2b748d10ee335961f75  scripts/isolated-e2e-runtime-guard.cjs
67ed25098de204fab647d90ecf264fd69d006565ac65e3db9aa535238f28a7bf  scripts/isolated-e2e-transport.ts
c719ee312753d5550be7b586cbf4c1fc7ded587ea79060f46d770b14e1a919c7  scripts/isolated-e2e-workspace.ts
923c2d5def64024f424465c7a4d3beaab62111ffcddd831a0b40fbeafb80ce25  scripts/verify-isolated-e2e.guard-test.ts
17ab6f19a472f15590a7f7864c03c8f31d5067c43cd4e8adf90d91fce0766440  scripts/verify-isolated-e2e.md
cc2f1d979f249dedf3ffd1bbf1c52cd92b70e97d372f01dddbef7a094c842685  scripts/verify-isolated-e2e.ts
3d3fb2c839528ffc027f1d5b2e9c9a006ef5a7bfa2a9450fda09af30a41fb703  src/lib/sentry.ts
7d702ffd3ef267e66856851e84948e13e6876bb3d629be160409985a83652084  tests/e2e/auth.e2e.ts
34904240fd6967ada65746641a0601bd980b1329d9023464bd31c47263df0ee0  tests/e2e/conversation-embed.e2e.ts
7c6461e2e1ee0e37319e0beb75d560cb6193c00d5ec2ac183b7fd3c3766b99dc  tests/e2e/conversation-placement.e2e.ts
7e34062840a76c9319fc77b4cb4a61a77f231d74800001caff6f55828f97f129  tests/e2e/embed-host-server.ts
0a49a022808a4d5141f16163eae16074629f842dd5911962df2a9b883a8d004b  tests/e2e/global-setup.ts
774dc5cbc48498e9387b982ec192366a3f3139291e3f9514b9686dbf19d5dae8  tests/e2e/home.e2e.ts
82d7c34386ce485b142d6e2635b20684dfa36017c16b43cd79358f3fdfdd8ac4  tests/e2e/isolated-env.ts
658129d5addc351bd2bb2c947925a73c3e65c3fa3e418e82e88422d992551a60  vite.config.ts
293b0953ba101bc166dacb2566d6722406d21955651d13c0a96ea12f28aa9b0e  wrangler.jsonc
f981cc79c37b89de335379642c04ff2f0ea95cc4ec5121f6e7e7c3cf55ac4de6  eslint.config.js
687c6d9d5512c133dc38bcfbadd073adb841fc89059e8347294b7f7df56cc45b  docs/reviews/2026-10-17/working/isolated-e2e-execution.md
b468fb9c67427c9d3aec07ee1105e63020923a631a9a2a00beb71a7ba3768bfd  /Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node
8ba83f64a5b1b99b54d93060de93dc17e8b5c215b139838d34940da191783f46  node_modules/@sveltejs/kit/package.json
9d2634a3aee36b0fa55994afe3bb143443f78fd4572d4e673962f1f9551689df  node_modules/@sveltejs/kit/svelte-kit.js
a3f83d312b3a4205754ae8fab33fbb67008f8024d2c0703a8daabf708391acbc  node_modules/@inlang/paraglide-js/package.json
2239f1d676e39c535982e82ac7c56d735e8b8d5b229dd060f547f848441d2975  node_modules/@inlang/paraglide-js/bin/run.js
96aee9fd252d0cc31f3c01468250961f5b338c797bc208700d7db926450c7659  node_modules/tsx/package.json
49fb46730ddeb226ac4fa9fb990d3573ac8f18fa4de02f1bf723c61d715710c2  node_modules/tsx/dist/loader.mjs
d92491ae4f3ac480996832aae0df1fa7d734e6fc2202a90f02ab3c1121643e71  node_modules/.bin/vite
6ec72418ee3eec493fed209010588f559e5e4e2bcce1d1da7381de65ad587a7e  node_modules/.bin/drizzle-kit
56e89ddfe5af1230c925942a30083f8a1077962e668e1c33b0785ab8c5caf7f5  node_modules/.bin/playwright
3baf6fb19ca2a2da0b739d984620e2c9d4aeba83d5ac68da9bacfb37d43afd61  node_modules/vite/package.json
fa03478846d229651a3c6aa64833ba2c6cbf580a798b92bd8f47c7480bafb5d8  node_modules/vite/bin/vite.js
c258e6134d938d6d718448274fd3e89ed9c05aeca7bb6bc7df22c89d943615c8  node_modules/drizzle-kit/package.json
44f5420e63c88e13e750f5233878b054e262c3223bd94eabf6ac05b2ae77abd7  node_modules/drizzle-kit/bin.cjs
ca170ec143a88ed3043ac953eb3b2377b2b97304104f4e1e23316684ce2c35af  node_modules/playwright/package.json
5e79302a6aad7d835d92d5ae6b4244c91cf61b28e94d7917279090e6c231f7a1  node_modules/playwright/cli.js
84d3d3f08e44bfbb2a9950cd1376d8312b9d7047635a910f04bbfaeaf44548d9  node_modules/wrangler/package.json
54f9ac65c8136f81ee4695844be67c37d543b40f3f6486f4234e2dce92b14a7d  node_modules/wrangler/wrangler-dist/cli.js
a2d62f4d6807cfcf807584d72a80749d05181a364769c1bc5dec8939ae9748aa  scripts/isolated-e2e-worker-entry.ts
1027309e515a373959b7a142eaae99e58e58e83abad177fa9766c32e26f5cd74  scripts/isolated-e2e-evidence.ts
```

## OID/owner/session closure — CURRENT 53-entry UNAPPROVED candidate

Supersedes the preceding 52-entry stage only, NOT approval or execution history. Before edits,
released implementation/docs and prior critical manifest were archived with SHA-256 under
`.dev/db-ownership-remediation-before/`. Read `e2e-worker-entry-remediation.md`'s final section
for actual delta, limitations, checks and required fresh review.

The new pure `scripts/isolated-e2e-database-ownership.ts` captures exact-name actual catalog OID
and owner OID immediately after successful CREATE bookkeeping, before marker initialization.
Ledger push precedes capture, so failed capture cannot lose the created name. Durable journal fields
are numeric validated uint32 OID/ownerOid, never generic context. Any missing original identity now
preserves all ledger DBs/workspace after unchanged best-effort runtime/API/native closure.

Before target cleanup marker/current_database proof, maintenance catalog must match original
name/OID/owner. Probe end is awaited, exact-name ALL-session count must settle to zero, and original
catalog identity is checked again before plain DROP. No FORCE, cancellation, termination, broad
prefix or name-only ownership fallback. Exact-name post-DROP catalog absence remains journaled.
Settling has a two-second elapsed deadline and maximum twenty 100ms pauses; it is not a whole-driver
watchdog or atomic cross-query lock against privileged concurrent replacement.

Existing direct Node verification: **49 pass / 0 fail / 0 skipped** (prior 44 plus five mock/pure
capture, failure/no-DROP, ordered cleanup, ledger-retention and OID-journal-type tests). Scoped
TypeScript, ESLint and Prettier PASS. No actual SQL, CREATE/migrate/drop, prep/build, runtime/browser,
E2E, PM/install/provider or commit was performed. Historical09 count proof is not a substitute for
these future exact identities. All actual PostgreSQL/workerd/browser/closure observations stay pending.

All **53** entries below were freshly recomputed. Relative to the preceding 52-entry candidate,
only runner, focused guard and evidence helper changed; 49 previous entries remain identical,
including execution history and all native/process/workspace/runtime-preload implementations.
The new ownership helper is the 53rd input. Fresh independent review plus separate explicit
ONE-third-run authorization after both owners release remain mandatory. **No execution approval.**

```text
0b4faad534104662a38f5df562623cba609c37244db1c80b9c9dde45664f7d78  AGENTS.md
cad1ff636b204b9ce77ad3f9e2512be694ef6b6a3933d8962a95c7b4953e1f35  docs/development.md
cdd09dd094da5d72794beaf121cbb8d90dccc3668a73288d1f7135bdb603ab73  drizzle.control.config.ts
70a913e468a0bb82bc464306a4dd94d7607e19da243ee62394d290d09badbe05  drizzle.organization.config.ts
a069e8b197e6e2d75fd2134009bdebd4906193c1371e80009b5d2f1ee243b1a7  fixtures/control/development-conversation.sql
1d89806c895bc48e28e84fdc74b9beea5f7aa58d3c9a058cba36f1cc5219a3f6  fixtures/organization/development-conversation.sql
ba35371a65c42c501225898a42e908a618141c2e785663be57249fb27597aaa9  fixtures/organization/e2e-conversation-embeds.sql
9393fa79e1c67c74edc26b610d65a4f7ed73d345a762465cc88340a33a2454ac  node_modules/.pnpm/playwright-core@1.62.1/node_modules/playwright-core/lib/coreBundle.js
fd527b1c174dc8b11a41874ce123ccd7065ef48671a603e1b9b62ba9d90dda79  package.json
93bd85f48ff07d99df20a73c041aa427572adbb8b4967009dcf9bb836c2848b2  playwright.config.ts
854da65efc9db7a9fe3b9fd9d1113e32bdcf4be6988577126b5bd65a5d5b80a9  pnpm-lock.yaml
67289bb07d7bf3bf655fc408ffcfae42783d3aa682ed3e6de49b7fb47e25cc8d  scripts/isolated-e2e-lifecycle.guard-test.ts
ec3a57a7b9dcb72e7b7e98db4a1ba82120b249c02308a36fbb45f7137ecea438  scripts/isolated-e2e-lifecycle.ts
337614107dbcfcba29e8204ec7dc4e2f322678cfd2a2bef95fa73a6d9a0d9cde  scripts/isolated-e2e-native.guard-test.ts
70aab74425619a223f83cdffebb0cea740abb18282baf2b748d10ee335961f75  scripts/isolated-e2e-runtime-guard.cjs
67ed25098de204fab647d90ecf264fd69d006565ac65e3db9aa535238f28a7bf  scripts/isolated-e2e-transport.ts
c719ee312753d5550be7b586cbf4c1fc7ded587ea79060f46d770b14e1a919c7  scripts/isolated-e2e-workspace.ts
4e1ad72a56855e4534b3b66d07d885b651867ee66cfdc59e46bb8a2c32bdbfa5  scripts/verify-isolated-e2e.guard-test.ts
17ab6f19a472f15590a7f7864c03c8f31d5067c43cd4e8adf90d91fce0766440  scripts/verify-isolated-e2e.md
fbf7b93f611474417788dd9d4a61277d2666677617418cac5e60b7dc99974c23  scripts/verify-isolated-e2e.ts
3d3fb2c839528ffc027f1d5b2e9c9a006ef5a7bfa2a9450fda09af30a41fb703  src/lib/sentry.ts
7d702ffd3ef267e66856851e84948e13e6876bb3d629be160409985a83652084  tests/e2e/auth.e2e.ts
34904240fd6967ada65746641a0601bd980b1329d9023464bd31c47263df0ee0  tests/e2e/conversation-embed.e2e.ts
7c6461e2e1ee0e37319e0beb75d560cb6193c00d5ec2ac183b7fd3c3766b99dc  tests/e2e/conversation-placement.e2e.ts
7e34062840a76c9319fc77b4cb4a61a77f231d74800001caff6f55828f97f129  tests/e2e/embed-host-server.ts
0a49a022808a4d5141f16163eae16074629f842dd5911962df2a9b883a8d004b  tests/e2e/global-setup.ts
774dc5cbc48498e9387b982ec192366a3f3139291e3f9514b9686dbf19d5dae8  tests/e2e/home.e2e.ts
82d7c34386ce485b142d6e2635b20684dfa36017c16b43cd79358f3fdfdd8ac4  tests/e2e/isolated-env.ts
658129d5addc351bd2bb2c947925a73c3e65c3fa3e418e82e88422d992551a60  vite.config.ts
293b0953ba101bc166dacb2566d6722406d21955651d13c0a96ea12f28aa9b0e  wrangler.jsonc
f981cc79c37b89de335379642c04ff2f0ea95cc4ec5121f6e7e7c3cf55ac4de6  eslint.config.js
687c6d9d5512c133dc38bcfbadd073adb841fc89059e8347294b7f7df56cc45b  docs/reviews/2026-10-17/working/isolated-e2e-execution.md
b468fb9c67427c9d3aec07ee1105e63020923a631a9a2a00beb71a7ba3768bfd  /Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node
8ba83f64a5b1b99b54d93060de93dc17e8b5c215b139838d34940da191783f46  node_modules/@sveltejs/kit/package.json
9d2634a3aee36b0fa55994afe3bb143443f78fd4572d4e673962f1f9551689df  node_modules/@sveltejs/kit/svelte-kit.js
a3f83d312b3a4205754ae8fab33fbb67008f8024d2c0703a8daabf708391acbc  node_modules/@inlang/paraglide-js/package.json
2239f1d676e39c535982e82ac7c56d735e8b8d5b229dd060f547f848441d2975  node_modules/@inlang/paraglide-js/bin/run.js
96aee9fd252d0cc31f3c01468250961f5b338c797bc208700d7db926450c7659  node_modules/tsx/package.json
49fb46730ddeb226ac4fa9fb990d3573ac8f18fa4de02f1bf723c61d715710c2  node_modules/tsx/dist/loader.mjs
d92491ae4f3ac480996832aae0df1fa7d734e6fc2202a90f02ab3c1121643e71  node_modules/.bin/vite
6ec72418ee3eec493fed209010588f559e5e4e2bcce1d1da7381de65ad587a7e  node_modules/.bin/drizzle-kit
56e89ddfe5af1230c925942a30083f8a1077962e668e1c33b0785ab8c5caf7f5  node_modules/.bin/playwright
3baf6fb19ca2a2da0b739d984620e2c9d4aeba83d5ac68da9bacfb37d43afd61  node_modules/vite/package.json
fa03478846d229651a3c6aa64833ba2c6cbf580a798b92bd8f47c7480bafb5d8  node_modules/vite/bin/vite.js
c258e6134d938d6d718448274fd3e89ed9c05aeca7bb6bc7df22c89d943615c8  node_modules/drizzle-kit/package.json
44f5420e63c88e13e750f5233878b054e262c3223bd94eabf6ac05b2ae77abd7  node_modules/drizzle-kit/bin.cjs
ca170ec143a88ed3043ac953eb3b2377b2b97304104f4e1e23316684ce2c35af  node_modules/playwright/package.json
5e79302a6aad7d835d92d5ae6b4244c91cf61b28e94d7917279090e6c231f7a1  node_modules/playwright/cli.js
84d3d3f08e44bfbb2a9950cd1376d8312b9d7047635a910f04bbfaeaf44548d9  node_modules/wrangler/package.json
54f9ac65c8136f81ee4695844be67c37d543b40f3f6486f4234e2dce92b14a7d  node_modules/wrangler/wrangler-dist/cli.js
a2d62f4d6807cfcf807584d72a80749d05181a364769c1bc5dec8939ae9748aa  scripts/isolated-e2e-worker-entry.ts
ba6c82dfe76decf2e9d533d44d8dc10968f050f28d102924c65cb547bac81473  scripts/isolated-e2e-evidence.ts
acfdb2f8dbe984fb124d5fd5f0f433d57da4b82fdd8795869282d692ea776c96  scripts/isolated-e2e-database-ownership.ts
```

## CREATE intent / acknowledgement-loss remedy — CURRENT UNAPPROVED 53-entry manifest

Supersedes the blocked 53 snapshot, not any historical evidence. Review report is at root
`working/e2e-third-safety-review.md`. Pre-edit actual files and prior canonical manifest are in
`.dev/create-intent-remediation-before/`, exclusive archive with 6/6 verified SHA256SUMS.
See appended CREATE-uncertainty section in `e2e-worker-entry-remediation.md` for exact delta and limits.

Only runner, evidence helper and focused guard changed (50/53 prior critical inputs byte-identical).
Pending intent is established before durable intent journaling and CREATE await; rejection stays
unknown. Journal failures cannot authorize cleanup. Global pending/unknown veto follows unchanged
runtime conjunction and precedes all cleanup probes/DROPs/workspace removal; no finished claim.
Successful CREATE ledger-before-OID capture and all existing identity/marker/session/absence guards
remain. No native/process/API/wrapper/preparation/source/provider/PM logic change.

Direct installed Node pure/mock/static checks: runner+lifecycle **44 PASS, 0 FAIL, 0 SKIP**;
TypeScript/ESLint/Prettier PASS. Five new extracted-statement guards plus all original 49 assertions
preserved byte-for-byte. The 10 unchanged native/socket/filesystem guard cases were not executed;
available inventory is 54, not a new 54-pass claim. No real runtime/database/browser/E2E execution,
SQL, preparation/build, package manager, install/provider or commit. Third execution NOT authorized.
UI source and PG spec releases and separate unknown-PID native audit remain separately owned.

Canonical manifest SHA-256 (`hash  path\n`, including final LF):
`64a6551947a1698ba2386ceb18ad8b1e8da3da48bb0079bcc2f01443cc5a104a`

```text
0b4faad534104662a38f5df562623cba609c37244db1c80b9c9dde45664f7d78  AGENTS.md
cad1ff636b204b9ce77ad3f9e2512be694ef6b6a3933d8962a95c7b4953e1f35  docs/development.md
cdd09dd094da5d72794beaf121cbb8d90dccc3668a73288d1f7135bdb603ab73  drizzle.control.config.ts
70a913e468a0bb82bc464306a4dd94d7607e19da243ee62394d290d09badbe05  drizzle.organization.config.ts
a069e8b197e6e2d75fd2134009bdebd4906193c1371e80009b5d2f1ee243b1a7  fixtures/control/development-conversation.sql
1d89806c895bc48e28e84fdc74b9beea5f7aa58d3c9a058cba36f1cc5219a3f6  fixtures/organization/development-conversation.sql
ba35371a65c42c501225898a42e908a618141c2e785663be57249fb27597aaa9  fixtures/organization/e2e-conversation-embeds.sql
9393fa79e1c67c74edc26b610d65a4f7ed73d345a762465cc88340a33a2454ac  node_modules/.pnpm/playwright-core@1.62.1/node_modules/playwright-core/lib/coreBundle.js
fd527b1c174dc8b11a41874ce123ccd7065ef48671a603e1b9b62ba9d90dda79  package.json
93bd85f48ff07d99df20a73c041aa427572adbb8b4967009dcf9bb836c2848b2  playwright.config.ts
854da65efc9db7a9fe3b9fd9d1113e32bdcf4be6988577126b5bd65a5d5b80a9  pnpm-lock.yaml
67289bb07d7bf3bf655fc408ffcfae42783d3aa682ed3e6de49b7fb47e25cc8d  scripts/isolated-e2e-lifecycle.guard-test.ts
ec3a57a7b9dcb72e7b7e98db4a1ba82120b249c02308a36fbb45f7137ecea438  scripts/isolated-e2e-lifecycle.ts
337614107dbcfcba29e8204ec7dc4e2f322678cfd2a2bef95fa73a6d9a0d9cde  scripts/isolated-e2e-native.guard-test.ts
70aab74425619a223f83cdffebb0cea740abb18282baf2b748d10ee335961f75  scripts/isolated-e2e-runtime-guard.cjs
67ed25098de204fab647d90ecf264fd69d006565ac65e3db9aa535238f28a7bf  scripts/isolated-e2e-transport.ts
c719ee312753d5550be7b586cbf4c1fc7ded587ea79060f46d770b14e1a919c7  scripts/isolated-e2e-workspace.ts
f84ba05bcd9133e49437200a9858ba6012e60716eb07fcf5fb676e413b03f36a  scripts/verify-isolated-e2e.guard-test.ts
17ab6f19a472f15590a7f7864c03c8f31d5067c43cd4e8adf90d91fce0766440  scripts/verify-isolated-e2e.md
93d8a3b2486e67b2ecc2092bfeb750bbccce2ecde20e9e9e2e415b1d65296605  scripts/verify-isolated-e2e.ts
3d3fb2c839528ffc027f1d5b2e9c9a006ef5a7bfa2a9450fda09af30a41fb703  src/lib/sentry.ts
7d702ffd3ef267e66856851e84948e13e6876bb3d629be160409985a83652084  tests/e2e/auth.e2e.ts
34904240fd6967ada65746641a0601bd980b1329d9023464bd31c47263df0ee0  tests/e2e/conversation-embed.e2e.ts
7c6461e2e1ee0e37319e0beb75d560cb6193c00d5ec2ac183b7fd3c3766b99dc  tests/e2e/conversation-placement.e2e.ts
7e34062840a76c9319fc77b4cb4a61a77f231d74800001caff6f55828f97f129  tests/e2e/embed-host-server.ts
0a49a022808a4d5141f16163eae16074629f842dd5911962df2a9b883a8d004b  tests/e2e/global-setup.ts
774dc5cbc48498e9387b982ec192366a3f3139291e3f9514b9686dbf19d5dae8  tests/e2e/home.e2e.ts
82d7c34386ce485b142d6e2635b20684dfa36017c16b43cd79358f3fdfdd8ac4  tests/e2e/isolated-env.ts
658129d5addc351bd2bb2c947925a73c3e65c3fa3e418e82e88422d992551a60  vite.config.ts
293b0953ba101bc166dacb2566d6722406d21955651d13c0a96ea12f28aa9b0e  wrangler.jsonc
f981cc79c37b89de335379642c04ff2f0ea95cc4ec5121f6e7e7c3cf55ac4de6  eslint.config.js
687c6d9d5512c133dc38bcfbadd073adb841fc89059e8347294b7f7df56cc45b  docs/reviews/2026-10-17/working/isolated-e2e-execution.md
b468fb9c67427c9d3aec07ee1105e63020923a631a9a2a00beb71a7ba3768bfd  /Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node
8ba83f64a5b1b99b54d93060de93dc17e8b5c215b139838d34940da191783f46  node_modules/@sveltejs/kit/package.json
9d2634a3aee36b0fa55994afe3bb143443f78fd4572d4e673962f1f9551689df  node_modules/@sveltejs/kit/svelte-kit.js
a3f83d312b3a4205754ae8fab33fbb67008f8024d2c0703a8daabf708391acbc  node_modules/@inlang/paraglide-js/package.json
2239f1d676e39c535982e82ac7c56d735e8b8d5b229dd060f547f848441d2975  node_modules/@inlang/paraglide-js/bin/run.js
96aee9fd252d0cc31f3c01468250961f5b338c797bc208700d7db926450c7659  node_modules/tsx/package.json
49fb46730ddeb226ac4fa9fb990d3573ac8f18fa4de02f1bf723c61d715710c2  node_modules/tsx/dist/loader.mjs
d92491ae4f3ac480996832aae0df1fa7d734e6fc2202a90f02ab3c1121643e71  node_modules/.bin/vite
6ec72418ee3eec493fed209010588f559e5e4e2bcce1d1da7381de65ad587a7e  node_modules/.bin/drizzle-kit
56e89ddfe5af1230c925942a30083f8a1077962e668e1c33b0785ab8c5caf7f5  node_modules/.bin/playwright
3baf6fb19ca2a2da0b739d984620e2c9d4aeba83d5ac68da9bacfb37d43afd61  node_modules/vite/package.json
fa03478846d229651a3c6aa64833ba2c6cbf580a798b92bd8f47c7480bafb5d8  node_modules/vite/bin/vite.js
c258e6134d938d6d718448274fd3e89ed9c05aeca7bb6bc7df22c89d943615c8  node_modules/drizzle-kit/package.json
44f5420e63c88e13e750f5233878b054e262c3223bd94eabf6ac05b2ae77abd7  node_modules/drizzle-kit/bin.cjs
ca170ec143a88ed3043ac953eb3b2377b2b97304104f4e1e23316684ce2c35af  node_modules/playwright/package.json
5e79302a6aad7d835d92d5ae6b4244c91cf61b28e94d7917279090e6c231f7a1  node_modules/playwright/cli.js
84d3d3f08e44bfbb2a9950cd1376d8312b9d7047635a910f04bbfaeaf44548d9  node_modules/wrangler/package.json
54f9ac65c8136f81ee4695844be67c37d543b40f3f6486f4234e2dce92b14a7d  node_modules/wrangler/wrangler-dist/cli.js
a2d62f4d6807cfcf807584d72a80749d05181a364769c1bc5dec8939ae9748aa  scripts/isolated-e2e-worker-entry.ts
a88bf2f54461a2ccb1fbfc8db6fc911225877dbeabd4bd4386d65d9e101d99de  scripts/isolated-e2e-evidence.ts
acfdb2f8dbe984fb124d5fd5f0f433d57da4b82fdd8795869282d692ea776c96  scripts/isolated-e2e-database-ownership.ts
```
