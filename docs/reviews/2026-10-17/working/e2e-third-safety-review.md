# Third-attempt independent safety review — BLOCKED

## Decision and authority

**Do not recommend the third attempt on this candidate.** One actionable blocking defect remains:
ambiguous CREATE acknowledgement failure is not represented in cleanup authorization. This review
is not execution authorization, and no third attempt was executed. Both earlier permissions are
consumed. Passing mock/static checks below do not waive this finding.

Reviewed root: `/Users/beowulf/code/demdis/juno`. The requested historical `working/e2e-*.md`
and `isolated-e2e-execution.md` documents now live under
`docs/reviews/2026-10-17/working/`; I read those actual files, AGENTS and development guidance.
The new report is written at the requested current `working/e2e-third-safety-review.md`.

Current 53-entry manifest verified **53/53 matching**. SHA-256 of its exact UTF-8 text (each line
`<hash><two spaces><path>\n`, including final LF; no Markdown fences) is:

`99c1da3635f322719ae59d926c6258a4ab558597e0c7ce0f95f135fe2aefbaa7`

This fingerprints the **blocked, UNAPPROVED candidate**, not a future corrected implementation.
Any correction requires a new manifest and fresh independent review, then separate explicit
coordinator authorization for at most one attempt after the other owners release coherent source.

## BLOCK-1 — uncertain CREATE can lose workspace while ownership remains unknown

**Location:** `scripts/verify-isolated-e2e.ts:478–481,599–600,640–642`;
`scripts/isolated-e2e-evidence.ts` database outcome whitelist.

Actual sequence is:

1. Await plain CREATE DATABASE.
2. Only on fulfilled client acknowledgement, push name into `owned`.
3. Journal `created`, capture original exact catalog OID/owner OID, then initialize marker.
4. Cleanup protects missing identities only for names already in `owned`.

A server may finish CREATE and the client may subsequently reject because its acknowledgement was
lost. Then the attempted target is absent from `owned`. For the first CREATE the ledger is empty,
so `owned.some(...)` is false; after runtime closure cleanup may remove the workspace and append
`finished`, without catalog evidence for that target. For the second CREATE, the first database can
be dropped and the workspace removed while the second target remains unknown. The durable planned
record does retain both names, which is useful recovery evidence, but does not distinguish
not-attempted from attempted/unknown. There is no per-CREATE started/unknown outcome or unresolved
intent latch. Workspace removal is not justified by successful-CREATE ledger completeness here.

This does **not** currently cause the unknown target to be dropped; the defect is unsafe loss of
recovery workspace and misleading cleanup completion in the presence of an unresolved resource.
Do not “fix” it by putting an unacknowledged target into the successful ownership ledger, treating a
transport rejection as absence, adopting an existing name, or dropping by name alone.

**Required bounded remedy:**

- Persist an allowlisted exact-role/name CREATE intent before sending CREATE; establish in-memory
  uncertainty before the await. Keep the successful-CREATE ledger push before OID capture.
- A rejected CREATE with unclassified/transport ambiguity must leave explicit nonsecret
  unknown/unresolved evidence. Do not serialize raw SQL/client errors or connection details.
- After best-effort existing runtime closure, unresolved CREATE identity must withhold workspace
  removal and cleanup-completed claims. Conservatively preserving all ledger resources as well is
  appropriate; no unknown target may enter automatic DROP authorization.
- Resolve uncertainty only through an explicit safe, exact-name recovery policy; never infer
  absence merely from rejection. A demonstrably definitive duplicate-name error is not ownership.
  It is acceptable to preserve conservatively rather than introduce complicated error classification.
- Add pure/mock cases for **both** first and second CREATE: fake server side effect followed by
  rejected client acknowledgement; assert durable intent/unknown, no unknown DROP, no workspace
  removal/no finished claim, and retention of already-owned resources under the chosen fail-closed
  policy. Also test pre-CREATE journal failure sends no CREATE.

**Independent reproduction, no SQL:** I extracted the actual CREATE/ledger statements and actual
missing-identity cleanup predicate from the current source into AsyncFunction/Function fixtures.
Mock `admin.unsafe` set a fake “server created” flag and rejected. In both first/second cases the
target was missing from the ledger and the actual missing-identity predicate did not reject.
No main(), connection, database, process launch or actual rm was invoked by this fixture.
The existing 49 guards do not cover this failure window: their new ledger test begins after a
simulated successful CREATE acknowledgement.

## Verified accepted portions — do not weaken while fixing BLOCK-1

### Worker module base and proof

- Wrangler main is private-root `e2e-worker.js`, outside the served `assets` directory.
  Generator imports default from `./workspace/.svelte-kit/cloudflare/_worker.js` and forwards
  named exports from the same original module. Original adapter-relative siblings retain their
  module base. No compiled-text paste/rewrite or stale/shared-output fallback exists.
- Mandatory fresh Worker read, private asset copy, private wrapper/config/env-file writes, receipt
  validation and post-build complete copied-source comparison still precede CREATE.
- Same workerd wrapper proves **both** Hyperdrive connectionStrings using exact role-specific
  current_database and run marker; resets proof before every proof request, closes each client,
  refuses app requests before proof, and forwards identical request/env/context to app.fetch.
  Global setup still performs HTTP proof and both direct markers before fixture mutation.
- The fake native module-graph guard exercises the actual generated wrapper, named-export identity
  and both failure paths. It is not actual Wrangler/workerd/binding proof.

### Acknowledged CREATE, original identity and cleanup

- After acknowledged CREATE, name ledger insertion precedes any journal/catalog/target operation.
  Exact-name catalog capture validates positive uint32 database OID and owner OID; immutable original
  identity is retained. Missing any identity in this successful ledger preserves **all** ledger
  databases and workspace, after best-effort runtime closure.
- Cleanup retains the AND of every owned process group, API close and independently captured native
  HTTP close plus **every** accepted/upgraded socket close, including partial/startup uncertainty.
  Browser exit, CLI exit and listening=false are not substitutes. Native journal state changes to
  closed only after transport.close resolves; not-launched is not manufactured browser proof.
- For each eligible target: original exact name/OID/owner catalog match **before opening probe**;
  exact current_database/run marker; probe end awaited in finally; all exact-name pg_stat_activity
  sessions settle to zero; original identity rechecked; **plain DROP DATABASE**; exact-name catalog
  count zero before workspace removal. Nonzero, invalid, changed, missing or rejected proof fails
  closed. No FORCE, backend termination/cancellation, broad-prefix DROP or port/name-based killing.
- The two-second/20-pause session bound checks elapsed time around awaited reads. It is not a
  whole-driver watchdog. A hung database operation/end or child command can keep the runner waiting
  and retain resources indefinitely; signal handling is not a guaranteed global deadline.
  This is a disclosed operational limitation, not proof of bounded total execution. Do not add an
  unreviewed outer kill timeout that skips ownership cleanup.

**Residual TOCTOU:** separate catalog, marker and session queries cannot atomically bind a later
plain name-based DROP to an earlier OID. A privileged concurrent actor can replace/rename a database
between the last identity check and DROP; a new session can also race and normally makes plain DROP
fail rather than being terminated. The rechecks reduce accidental/stale identity risk but do not
provide an atomic lock. No impossible “defeat a malicious superuser” gate is required by this review;
an otherwise corrected candidate may be assessed for the stated cooperative local environment with
this residual explicitly retained.

### Durable recovery evidence and redaction

- Exclusive ignored `.dev/e2e-evidence-<runId>/lifecycle.jsonl` lives outside removable workspace;
  directory 0700/file 0600, exclusive create, synchronous append/fsync/descriptor finally-close.
- Reconstructed fields are limited to run/derived exact names, numeric OID/owner/session counts,
  enum phases/outcomes, registered detached-leader PID/PGID and truthful native/cleanup state.
  No env/argv/DSN/ws endpoint, arbitrary exception/context, invitation or other capability fields
  enter this journal. Invalid inputs produce fixed errors. Journal failure at cleanup entry still
  attempts runtime closure and withholds drops/removal.
- These are journal guarantees, not a promise that raw child stdout/stderr is universally secret-free.
  Existing output filter masks private loopback ws paths; raw runtime/build logs must remain private.
  The journal does not include generic application output. Fsync is not immunity to manual deletion,
  disk failure or a whole-machine crash.

### Direct CLIs, package layout, source and providers

- Both review/coordinator gates and no-script-args check remain before preflight/allocation.
  Future strict entry remains the pinned absolute Node 24.22.0 binary plus absolute installed tsx
  loader and runner, with both acknowledgements. **Do not use the ordinary package-manager script.**
  No pnpm/npm/npx/yarn/vp/corepack bootstrap/install/download fallback is allowed.
- Preparation resolver permits only the two exact installed Node sync/Paraglide arrays;
  Vite/Drizzle/Playwright use existing reviewed shims, Wrangler its installed direct Node entry.
  Inspected command resolution, preflight metadata and pinned coreBundle hash gate remain unchanged.
- Independently read-only checked **76/76** declared dependencies: valid names, real scope containers,
  target containment/permitted direct-or-pnpm layout, regular identity-matching manifests, and
  root lock importer specifier/installed version agreement. Safe package fixtures prove private
  real root/scope containers and metadata separation. No private root .bin/cache/hidden metadata
  sharing is added. Shared package contents remain writable installations, not a read-only or
  complete transitive integrity/network sandbox. The earlier metadata incident is not erased.
- Git-filtered current tracked/nonignored-untracked regular-file copy retains explicit roots,
  ignored/private/generated exclusions, ancestor/leaf symlink rejection, complete byte manifest,
  source comparisons after copy/build/suite; no shared generated output fallback.
- Preparation uses filtered env/private HOME/cache and fake credentials for **both** fresh loopback
  URLs and private bindings. Runtime config rewrites **both** Hyperdrives, excludes deployed env/
  providers/services, uses explicit empty env-file/local Wrangler, metrics false, no inherited
  provider/upload credentials. Sentry SDK is disabled in test mode and upload token is absent;
  local Inlang plugin is used. No external provider/email/Hatchet/Python coverage is claimed.
  These safeguards are not OS-level egress prevention.

## Actual independent verification and archives

Permitted work only: read-only inspections, direct installed Node guards/static CLIs, local mock/temp
fixtures, and this report. No sync/prep/build/SQL/admin connection, app, Wrangler, BrowserServer,
Chrome, E2E, provider, installation, package manager, source edit or commit was performed.

- Direct Node 24.22.0 with installed tsx loader and the three guard files: **49 passed, 0 failed,
  0 skipped**, exit 0 (44 prior plus five ownership cases). Native guards use only tiny ephemeral
  loopback socket fixtures, not a browser/application.
- Direct existing TypeScript standalone check on runner, six helpers, three guards, isolated-env
  and Playwright config: PASS, exit 0.
- Direct existing ESLint on that scope plus eslint.config.js and CJS preload: PASS.
- Direct existing Prettier --check on the same scope: PASS.
- Read actual archived/current runner and evidence diffs plus ownership-guard delta. The old 44
  cases remain; the five new cases strengthen ownership but omit BLOCK-1.
- Verified all **6** SHA256SUMS entries in `.dev/db-ownership-remediation-before/` and all **5**
  entries in `.dev/worker-entry-remediation-before/` against actual archived bytes.
  Archived current 53 manifest exactly matches the candidate below. Archived PRIOR-52 manifest
  exactly matches the last manifest in its archived review-input doc; its canonical-text SHA-256:
  `20dbd7001740d3956ed589937cf3a2b452a0ee29a083a13912b93f1db6be5168`.
  Archive source/docs were not edited. Prior approved histories remain intact.
- Second-attempt history still reports optimized private build/receipt/source checks passed, then
  unresolved relocated Worker imports; **0 collected/0 executed of 19 expected**, no actual
  Hyperdrive/browser closure proof. This review neither retroactively invents missing second-run
  identities nor runs the separately owned catalog audit.

Other agents' presentation-label and new PG SPEC changes are outside the 53 critical files.
Their source release remains a separate prerequisite to any future artifact execution.
The ignored full-unit native template is separate and receives no approval here.

## Full freshly verified critical manifest — BLOCKED snapshot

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
