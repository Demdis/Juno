# Renewed independent isolated-E2E safety review

## Decision: APPROVE ONE second LOCAL execution, conditional on separate coordinator authorization

This is renewed **safety approval, not execution authorization**. The first approval was consumed by
the first actual attempt: exit 1 during private Vite config loading, missing private
`.svelte-kit/tsconfig.json`, 0/19 cases executed, no databases created, private workspace removed.
That immutable history and the original approved manifest are not replaced or edited.

I independently reviewed the current combined preparation/no-install/package-layout delta, actual
source interfaces and installed CLI inputs, rather than relying on the candidate's passing-check
summary. No current safety blocker was found in that bounded delta. Approval applies to the exact
fingerprinted candidate below, not arbitrary later changes or automatic retries.

No real sync, locale compile, app build, database connection/CREATE/migration/fixtures/drop,
application server, browser or E2E execution was performed in this review. No package manager,
installation, source fix, metadata repair or commit was performed. Only safe guards, direct existing
static CLIs and read-only inspections ran. Ports 5173/5183/5184 were not contacted or stopped.
The coordinator must coordinate with the sole round-4 5184 runtime owner before releasing execution.

## Actual source and installed-interface findings

### Direct owned preparation and arguments

- In `main()`, both authorization acknowledgments and rejection of extra script arguments precede
  preflight, private allocation and launch. The installed Playwright ownership hash gate is unchanged.
- Read-only preflight checks the exact current `i18n:compile` script, SvelteKit and Paraglide bin
  mappings, tsx default loader export, and existing Node/CLI/loader files. There is no bootstrap,
  install, download or missing-tool fallback.
- The two preparation argv arrays use the running `process.execPath`, installed
  `@sveltejs/kit/svelte-kit.js sync`, then installed `@inlang/paraglide-js/bin/run.js compile`.
  The remaining Paraglide arguments exactly match the declared package script:
  `--project ./project.inlang --outdir ./src/lib/paraglide --emit-ts-declarations --strategy cookie preferredLanguage baseLocale`.
  I read the installed CLI implementations, not just their manifests. SvelteKit parses `sync`,
  creates the placeholder generated tsconfig before config loading, and invokes sync under cwd.
  Its sync mode defaults to development; this is preparation, not the subsequent app build mode.
  Paraglide's Commander definition accepts the two paths, boolean declarations flag and variadic
  strategy values, resolves project from cwd, and compiles once without watch.
- `resolveOwnedCommand` permits the current absolute Node executable only for those two complete
  exact argv arrays. It rejects package-manager names/paths, arbitrary Node scripts/flags and unknown
  or arbitrary absolute commands. Its other accepted command names remain only Vite, Drizzle and
  Playwright, mapped to their existing root `.bin` shims. These inspected shims exec installed Node
  entry files; they do not invoke pnpm or an installer. Wrangler still uses the installed direct
  `wrangler-dist/cli.js`; the host uses Node's `--import` tsx loader. No package manager is part of
  the approved outer command either.
- Every preparation command goes through the existing owned `command()` and `launch()`: reserve
  launch slot before spawn, private workspace cwd, explicit child env, actual child PID registration,
  await child exit, then await independent group/API completion; nonzero exit or abort stops progress.
  No unmanaged preparation spawn was added.

### Private layout, environment and phase order

- The private node_modules root and scoped containers are real directories. Only validated declared
  package names are linked. Source targets must remain under installed root node_modules in the
  permitted direct or expected pnpm-store package layout, with regular identity-matching manifests.
  Hidden names/targets, linked scopes/root, escaped targets, manifest symlinks and preexisting private
  layouts fail closed. Root metadata, dotfiles, caches and `.bin` are not enumerated or linked.
- I independently read-only checked **76/76 declared packages** against actual target containment,
  permitted target layout, regular manifest identity, real scope containers, and root lock importer
  specifier/resolved version. Named/scoped import and metadata-write separation are also exercised by
  the safe temporary fixtures. This is not a full transitive dependency integrity audit.
- Private package contents still refer to installed shared packages. This is **not an immutable
  node_modules sandbox**, OS filesystem/network sandbox, or guarantee that a third-party package
  cannot write inside its own installation. The CF42 pnpm 11 auto-install and shared-metadata
  write-through incident remain disclosed; there is no historical “root untouched” claim and no
  attempted root restoration.
- Actual order is current regular-file source copy/manifest -> package layout -> private Wrangler
  and Vite configs -> owned sync -> owned locale compilation -> optimized Vite build -> source
  recheck -> run-specific build receipt/fresh Worker verification -> private runtime files -> CREATE.
  Preparation/build receive the same filtered production-NODE_ENV child environment and private HOME.
- Both preparation DB URLs preserve only validated fresh run-specific literal-loopback database
  names and substitute fake preparation-only username/password. Both private Hyperdrive binding
  URLs use that same preparation environment. No parent admin DB credentials are supplied to these
  commands. The generated env-file path is private; its empty file is written for runtime after
  build. The private source copy excludes real dotenv/dev-vars and generated output.
- Build argv is unchanged: `vite build --mode test --config e2e.vite.config.ts --configLoader runner`.
  Its envDir/cache and output remain private. Build proof checks test mode, production optimization,
  production NODE_ENV and absent upload token. Receipt and fresh Worker checks precede every CREATE.
  Root generated Paraglide/build files are neither copied as source nor selected as build output.

### Preserved accepted safety boundaries

- Source copy still uses Git tracked plus nonignored untracked current bytes, explicit path allowlist,
  regular-file and leaf/ancestor symlink rejection, private-artifact/generated exclusions and SHA
  manifest. Complete selected source is rechecked after copy, after build before CREATE and after suite.
- Fresh cryptographic run identity, exact role-specific DB names, atomic CREATE without IF NOT EXISTS,
  successful-CREATE ownership ledger and per-database marker remain intact. Direct name/marker checks
  and actual **both** runtime Hyperdrive connectionString name/marker proofs precede fixtures/mutations.
  The Worker forwards the identical bindings to the application and rejects requests before proof.
- The previously accepted parent ownership model is preserved: separate command/server/browser groups,
  actual BrowserServer PID/API handle, fail-closed incomplete startup, and Wrangler descendant preload.
  Cleanup is still the AND of every registered exact-owned group disappearance, API handle closure,
  native HTTP close and **every accepted/upgraded socket close**, with no startup uncertainty.
  Only then may successful-CREATE ledger DBs be dropped and workspace removed. Failure preserves
  resources; no name/port-based kill, broad prefix drop, populated-DB or running-server fallback.
- Native transport creation-time latches, public HTTP-factory capture, exactly-one loopback endpoint
  proof and factory restoration are retained. The safe native fixtures exercise real close-in-progress,
  idle/upgraded sockets, bind failure, late/partial capture and independent API/group failure.
  They are not an actual BrowserServer/OS shutdown demonstration.
- Filtered provider environment, test-mode Sentry SDK disable and absent source-map upload token remain
  unchanged. No live provider/email/Hatchet/Python/clustering coverage is implied. Released application
  fixes (retired 410, settings accessibility and moderation label) are not new safety exceptions;
  fixture typing changes do not alter these boundaries or establish application correctness.

### Formatting, guards and targeted CJS lint rule

The nine historical before/after AST fingerprints compare equal. I independently recalculated the
current fingerprints for the five unchanged-by-subsequent-remediation files: lifecycle, transport,
CJS preload, lifecycle guards and isolated-env; each matches its pre-format AST fingerprint. The
runner, workspace helper and two other guard files have subsequently authorized substantive changes
and were reviewed as current code, not falsely described as format-only.

The replacement matcher walks TypeScript AST leaf tokens and preserves token kinds, decoded literal
contents and source positions. It ignores trivia/trailing commas, not protocol/SQL literal contents.
Fragments must exist before ordering comparisons. Negative mutations actively test removal, comments,
reordering, wrong env/cwd/bindings, unowned launch, missing exit/finish/PID registration and impostors.
Original assertions were strengthened rather than deleted to hide format failures.

The exact-file ESLint override for `scripts/isolated-e2e-runtime-guard.cjs` sets CommonJS and disables
only `@typescript-eslint/no-require-imports`. This is justified for synchronous Node `--require`
preload installation. Other applicable rules remain active; there is no global ignore/suppression.

## Independent verification actually performed

From `/Users/beowulf/code/demdis/juno`, using only the existing Node binary:

```sh
/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node \
  --import ./node_modules/tsx/dist/loader.mjs --test \
  scripts/verify-isolated-e2e.guard-test.ts \
  scripts/isolated-e2e-lifecycle.guard-test.ts \
  scripts/isolated-e2e-native.guard-test.ts
```

**41 passed, 0 failed, 0 skipped**, exit 0. Only tiny ephemeral native loopback sockets, temporary
Git/dependency fixtures and mock process/DB/API cases were used, not app/browser/database startup.

Also independently passed (all exit 0):

- Direct `node node_modules/eslint/bin/eslint.js` on ESLint config, CJS preload, runner,
  lifecycle/transport/workspace, all three guards, isolated-env and Playwright config.
- Direct `node node_modules/typescript/bin/tsc --ignoreConfig --noEmit --target esnext --module esnext
  --moduleResolution bundler --types node --esModuleInterop --skipLibCheck` on the nine TS files above.
- Direct `node node_modules/prettier/bin/prettier.cjs --check` on that same TS scope plus ESLint
  config and CJS preload.
- Focused tracked-input `git diff --check`; current untracked harness files were read and covered
  by the direct scoped static checks rather than assumed covered by ordinary git diff.
- Independently recomputed **50/50 SHA-256 entries**, all matching the released candidate, including
  package.json, pnpm-lock, Node binary, tsx loader, installed preparation bins, retained shims/CLIs
  and pinned Playwright implementation. Recomputed again before writing this review.

Installed primary interfaces and root lock importer versions agree:

| Tool | Installed/resolved version | Reviewed entry |
| --- | --- | --- |
| Node | 24.22.0 | absolute binary below |
| SvelteKit | 2.70.2 | svelte-kit.js -> src/cli.js |
| Paraglide | 2.23.2 | bin/run.js -> dist/cli/index.js / compile command |
| tsx | 4.23.12 | package default export ./dist/loader.mjs |
| Vite | 8.2.1 | .bin/vite -> vite/bin/vite.js |
| Drizzle Kit | 0.31.10 | .bin/drizzle-kit -> drizzle-kit/bin.cjs |
| Playwright / core | 1.62.1 | cli.js / pinned lib/coreBundle.js |
| Wrangler | 4.123.0 | wrangler-dist/cli.js |

## Exact future entry — DO NOT execute from this review

Only after the parent separately authorizes fresh local DB creation, migrations, fixtures, private
preparation/build, owned runtimes/browser and cleanup, approve **one** second local attempt:

```sh
cd /Users/beowulf/code/demdis/juno
JUNO_E2E_EXECUTION_APPROVED=independent-safety-review-complete \
JUNO_E2E_COORDINATOR_AUTHORIZED=fresh-local-e2e-approved \
/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node \
  --import /Users/beowulf/code/demdis/juno/node_modules/tsx/dist/loader.mjs \
  scripts/verify-isolated-e2e.ts
```

No pnpm/npm/npx/yarn/vp/corepack outer or private command; no additional script args, alternate
launcher, shared assets or server-reuse fallback. Node owns `--import`; it is not a script argument.
Both gates remain mandatory. This approval does not set them or authorize a retry after failure.
Changed critical inputs require renewed review, not changing a hash to bypass a gate.

Real private sync/compile/build success, Vite/adaptor/cache behavior, Wrangler/workerd explicit
env-file precedence, migration/fixture/CREATE/drop behavior, both live Hyperdrive proofs, the 19-case
browser coverage, HTTPS-to-loopback behavior, actual OS descendant termination and actual
BrowserServer/native closure **remain unproven**. Separate fresh DO/crypto verification does not
substitute for those observations. No production telemetry or all-dependency immutability claim.

## Independently verified NEW critical SHA-256 manifest

This is a new approval snapshot of the 50 current candidate inputs, not an overwrite of the original
approved manifest/history. It fingerprints specific reviewed inputs, not every transitive package or
every application file; the harness additionally checks its complete copied-source manifest.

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
