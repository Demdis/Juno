# Independent incremental CREATE-intent safety review

## Decision: bounded remediation APPROVED; actual execution BLOCKED

The CREATE-acknowledgement-loss defect (BLOCK-1 in the prior third-attempt safety review) is
resolved in this **static 53-input candidate**. No new blocking defect found within that bounded
delta. This approves the artifact/remediation only: **do not recommend or execute a third E2E
attempt**. Two E2E permissions are consumed; actual coverage remains **0/19 cases**, with no third
permission. This report sets neither execution acknowledgement nor coordinator authorization.

The separate known native startup failure remains **FAIL / historical cleanup unproved**.
Read the complete `full-unit-native-smoke.md` and `full-unit-native-startup-audit.md`, including
its appended bounded observation-time classification. That later zero-candidate result under its
installation-tree/new-child assumptions is not historical PID/API/group/native socket closure
proof and does not turn the failed smoke into PASS. Primary cause was discarded; no particular
spawn/browser/TMP-path cause is established. A proposed private diagnostic/early-spawn variant
(54d) has no approval here and no new launch is authorized. Actual third E2E remains blocked until
the known startup issue has a separately reviewed disposition, source releases are coherent,
and fresh explicit execution permission exists. Root browser owner 9f was not contacted.

## Actual delta and fail-closed behavior

Inspected actual archived/current diffs, not just author summaries:

- Only runner, evidence helper and focused guard changed; **50/53 unchanged**. Runner creates
  an in-memory pending entry synchronously, then writes/fsyncs exact-role/derived-name
  `create-intent`, **before** awaiting CREATE. Intent journal failure sends no CREATE and leaves
  the latch set. CREATE rejection sets unknown before journaling `create-unknown`; duplicate-name
  rejection is conservatively retained too, never adopted as ownership or treated as absence.
- Acknowledged CREATE still enters the successful ledger before journal/catalog/target work.
  Pending clears only after the `created` append succeeds. A failed created append preserves the
  latch; a later identity-capture failure is covered by the existing global missing-identity veto.
- Cleanup still first attempts the unchanged runtime closure conjunction. Nonempty pending/unknown
  then vetoes **every** cleanup catalog/probe/DROP, including already-known targets, and workspace
  removal/finished claims. Failure of cleanup evidence also withholds destructive continuation.
  `cleanup(runtimeAndClosed=true,...)` describes runtime closure only, not completed DB cleanup.
- No automatic unknown-target DROP, exact-name adoption/recovery, CID/name/PID guessing or raw
  exception journaling was added. Finite phase/outcome enums are the only evidence schema expansion.
  Intent/unknown/created journal failures remain conservative; partial disk writes or machine failure
  are not claimed impossible.

The five new cases execute extracted actual CREATE and cleanup statements with injected operations
and real temporary safe journals: first and second server-side-effect/client-ack rejection,
in-flight intent, intent/unknown/created journal failures, and executable order/removal assertions.
Both ack-loss cases prove durable intent/unknown and no resource operation/removal/finished; the
second retains the earlier known DB. The in-flight case exercises cleanup while pending; settling
its mock promise afterward is not claimed as a complete signal/process-race simulation.
Journal failures are injected method failures, not a disk-fault/fsync hardware experiment.
No real DB operation or runner main was invoked.

## Independent verification actually performed

- Recomputed every current critical hash: **53/53 match**, with exact canonical manifest SHA-256
  **`64a6551947a1698ba2386ceb18ad8b1e8da3da48bb0079bcc2f01443cc5a104a`**.
  Format is exact UTF-8 `hash  path\n`, final LF included, no Markdown fences.
- Verified **6/6** archived SHA256SUMS entries in
  `.dev/create-intent-remediation-before/`. Compared against archived PRIOR-53 manifest and actual
  source bytes. Removing only the new guard block reproduces the prior focused guard byte-for-byte;
  lifecycle/native guards are hash-identical. Thus all **49 prior cases/assertions** are preserved,
  plus five new cases, not silently replaced.
- Ran direct installed Node **24.22.0**, absolute installed tsx loader, `--test` with
  `scripts/verify-isolated-e2e.guard-test.ts`,
  `scripts/isolated-e2e-lifecycle.guard-test.ts` and
  `scripts/isolated-e2e-native.guard-test.ts`: **54 PASS, 0 FAIL, 0 SKIP**, exit 0.
  This independently includes the author's unexecuted ten unchanged native/socket/filesystem cases.
  Native here means tiny ephemeral loopback HTTP/socket fixtures, **not** Chrome/BrowserServer,
  workerd, application readiness or native-smoke success.
- Direct installed TypeScript standalone no-emit check: **PASS**, exit 0, runner, six helpers,
  three guard files, isolated-env and Playwright config. Author's lint/format PASS is not relabeled
  as an independently executed check.

Read canonical predecessor, appended remediation/review inputs, development guidance, actual runner,
evidence, ownership, lifecycle, transport, workspace, Worker generator, isolated-env, global setup
and Playwright config. Fresh hashes plus executable guards establish unchanged inherited boundaries:
both gates/no-args before allocation, installed-only exact command resolution/no PM fallback;
private real package/scope containers with declared package-only links, no root metadata sharing;
Git-filtered current regular-file copy, symlink/private/generated exclusions and complete source
comparisons; fake preparation credentials for both bindings, private HOME/config/env file,
filtered provider environment and production-shaped test-mode receipt before CREATE.
Shared package contents are not a read-only transitive-integrity or OS-egress sandbox.
The predecessor's read-only 76-package lock/version audit is inherited history, not a fresh
76-package lock audit in this incremental review; fresh critical pins and layout fixtures passed.

Original exact-name/OID/owner capture and recheck before probes and DROP remain intact, as do exact
database/run-marker proof, awaited probe close, all exact-name sessions settling to zero, plain
DROP and exact catalog absence before workspace removal. No FORCE/termination/broad-name cleanup.
All-source receipt checks and wrapper original-module-base/named exports remain intact; same Worker
must prove both bindings before app requests. Playwright stays managed-endpoint-only, without
webServer launch/reuse. API/group completion AND independently captured native HTTP/all accepted
and upgraded socket close latches remain required, including partial startup uncertainty.
No CLI exit, listening=false, or not-launched label is promoted to browser proof.
Journal remains reconstructed allowlisted scalars, exclusive 0700/0600, append/fsync/close, outside
removable workspace; raw child logs remain private and are not universally secret-free.

Residual cross-query OID/name TOCTOU in a cooperative local environment and lack of a whole-driver
watchdog remain disclosed and unchanged. A hanging SQL/end can retain resources indefinitely.
These are not claims of atomic protection against a privileged concurrent replacement.

Only permitted read-only inspection, direct Node static/mock guards, their local temporary fixtures,
and this report were performed. **No SQL/admin connection, prep/sync/build, Wrangler/app,
BrowserServer/Chrome, provider, package manager/install, E2E, source edit or commit.**
Old reports/archives were not rewritten. No root app source writer or runtime was touched.

## Exact independently verified 53-input candidate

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
