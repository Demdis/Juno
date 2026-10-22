# Isolated nested Kit loader remediation — UNAPPROVED

## Decision, history and scope

**Preparation only is complete for independent review of the exact two candidates below. Neither candidate is approved, staged, released or executed. This document supplies no new run permission.** Work/checks occurred on **2026-10-18 UTC**; this is the requested `2026-10-17/working/` canonical location.

Root: `/Users/beowulf/code/demdis/juno`.

- **Client D:** `/Users/beowulf/code/demdis/juno/.dev/client-unit-44b6d83d-351f-4f81-b645-f76302d4204f/`
- **Server D:** `/Users/beowulf/code/demdis/juno/.dev/server-observer-2247cc27-18f1-49e0-95f8-1a174962f7f0/`

These are the two retained drafts, completed in place without a third candidate or alternative remediation. Both are Git-ignored, canonical current-UID directories **0700**, with final regular files **0600**, single-link and no symlinks. Preparation metadata and new manifests explicitly set SOURCE, client, server, full-suite and native-browser authorities **false**.

The old client `0ed14480-486d-4d8c-97bc-b671f6e0452e` attempt remains **overall FAIL and its one invocation permission SPENT**. Its **36 files / 119 executed-and-passed cases** were a positive test-evidence subgate, not overall client success. Its post-execution exact private dependency-container proof rejected the extra **`.vite-temp`** entry. That entry, its contents, the executed workspace/caches, and all old evidence remain retained and unchanged. See [isolated-client-subset-execution.md](./isolated-client-subset-execution.md).

Old server `f81d9706-8528-4b2f-b20b-b923f1f807e2` remains **STAGED_NOT_EXECUTED**, not a server PASS. Its nested-loader exposure is a latent concern, not an observed server execution failure. User PostgreSQL credential reuse remains **PENDING**, with no secret read or permission inferred. The earlier Native and E2E outcomes are not rewritten by this preparation.

Only infrastructure/helper/reference/test sources and explicit safe preparation bindings were copied. No old workspace, source snapshot, release, execution log, cache, data directory, URL-bearing configuration or `.dev.vars` was copied. Historical filename-only inventories and safe installed-CLI/plugin records were read as immutable references, not copied into new staged state. No Root product source was edited. This report is the only nonignored Root file written for this remediation.

## Exact candidate identities and parent preservation

| Binding | Client | Server |
| --- | --- | --- |
| New `pins.json` entries | **565** | **591** |
| New `pins.json` SHA-256 | **`cbfdb2db688542242ca306e08c4da74c55facb6d06db8d22a6879945ba993587`** | **`d4e554b651805412703c2e9dbb976679fa57835cc47fbf7088c33726df7d015a`** |
| `driver.mjs` SHA-256 | `e1245653e20a9359212215df0ade77782692128cde9a0ed5d9c09f5f8d67fa8f` | `82909c2586768582fb8089cf3cd01f8b0726d19b91cbd798eca447bf844e66ca` |
| `isolated-e2e-runtime-guard.cjs` SHA-256 | `cf3db59b10fbe7268eb890be2bae9c4569ae8c7012e2751aecb4ca538349b3ba` | `e2092be7bdd372c457584892fe03d720fa1a2dad3d21743576cdc196deb075cd` |
| `pins.mjs` SHA-256 | `22adeb7f14aa0a16566098a048ae5db5815cd3d7e32b36cee93e8e9f0ee6f892` | `ef4bb4deac62434614838dde04480808bd7d88dfe83c55784f6c3b23c081af35` |
| Immediate complete parent subset | **519 entries**, old client 0ed | **531 entries**, old server f81 |
| Immediate parent manifest SHA-256 | `f184f3240e7592888e2d864179d05cde6ca29d89fb628e30208780ad505602e6` | `7f8d8aac5178e602683e779618710aa1c6c57354d5090ce64320df31979da81f` |

Every immediate-parent entry remains present with its unchanged path/hash, and the exact immediate-parent manifest itself is additionally pinned. Older parent manifests/subsets remain inherited. No old manifest was edited or repinned. Original client helper-lineage metadata is retained in full as `inheritedLineage`; its historical file comparisons were actually repeated. New immediate unchanged-helper lineage comprises **18 client / 12 server pairs**, normalized only for operational UUIDs where applicable. Both candidates retain the **76 declared-package** boundary.

Original complete assertion sources are retained in `parent-assertions/`. Server `refs/` is a byte-exact copy of the prior infrastructure/reference/test-source directory, including the original 71/73/106 suites and their source fixtures. These are not copied application workspaces or execution artifacts.

### Shared complete bytes

These hashes are identical in both candidates, verified over actual files:

| Shared file | SHA-256 |
| --- | --- |
| `kit-config-runner-hook.cjs` | **`7ad219336c242df2f9e55ba1a23ae167474f4d3c72bdc934cacdad144ad19a6b`** |
| `kit-cli-context.cjs` | `27372e73326b2ed3fe9cb38f6086bd0a7ba46679d2c7302eb241361796c20ebf` |
| `kit-activation.mjs` — parent read-only reader, no hook import | `64deb3db572e2c8caa03f1d2237edb31d760ba4255ad271710445b345466ff04` |
| `kit-hook.guard-test.mjs` | `5395cf3e0d3dc2238c91c3cd75115594cc9b7714e77c73ac94644919b4abe0bb` |
| `remediation-deltas.mjs` | `4939bcb4eb1ec605292d9361180600b180ceb8b059fe73dbd4ecefcc800e4fab` |
| `hook-bindings.json` | `b8e28df0f8064bb263d948588a471deddba06d4aaedb6d2719d99fce807741d6` |
| `make-pins.mjs` | `186f6a4725e7da26d7f5969997fdb6f0c2bbd729473ab3323ac92b852214b945` |
| `verify-preparation.mjs` | `8bc9d9a66d220ca8e794f1356f1dfc9425822a9f8102be5f4d7a9b0380d7a18c` |

The three self-contained `kit-mock-*.mjs` sources are identical across candidates too. Preparation verification compares **11 shared files** in full, including those mocks. The hook has no per-candidate hardcoded UUID: its installed target is fixed and its evidence coordinates are its own validated private directory/PID, not environment authority.

## Diagnosis and the one virtual statement change

**Version correction/precision:** this proposal is bound to actual installed **SvelteKit 2.70.2 / Vite 8.2.1**, not a generic or older loader description. Runtime Node is **v24.22.0**, at `/Users/beowulf/.vite-plus/js_runtime/node/24.22.0/bin/node`; the separately pinned Node declarations are **@types/node 24.13.3**.

Static inspection of pinned Vite `dist/node/chunks/node.js`, around 37049, shows its ESM bundled-config loader chooses the nearest `node_modules/.vite-temp`. This path has no supported `tempDir` option for the proposed fix. A top-level Vitest `--configLoader runner` does not supply the missing option to Kit's separate nested call.

Pinned Kit `src/core/config/index.js`, around 180–205, imports the normal peer `resolveConfig` and calls it with `{}`, `'build'`, and the original mode expression. The exact target is:

```text
/Users/beowulf/code/demdis/juno/node_modules/.pnpm/@sveltejs+kit@2.70.2_@opentelemetry+api@1.9.1_@sveltejs+vite-plugin-svelte@7.3.0_svelte_a3a04e12c41a9e60a8218e85b9816adc/node_modules/@sveltejs/kit/src/core/config/index.js
```

Only the virtual source supplied by Node's synchronous **load** hook changes:

```diff
-resolved = await resolveConfig({}, 'build', mode ?? process.env.MODE ?? 'production');
+resolved = await resolveConfig({configLoader:'runner'}, 'build', mode ?? process.env.MODE ?? 'production');
```

| Target source binding | SHA-256 |
| --- | --- |
| Original physical Kit core/config source | `3febf1061357be7719281aa3872496c49d45ac461ed49083178630560607d610` |
| Exactly patched virtual source | `03c4074dfe9248a7a6fa538e725e9f99a9245b10d681865515999e8aa5365688` |

The pure patch requires the complete original hash, valid string/Buffer source, lossless UTF-8, **exactly one** original statement and no already-patched statement. Its full inverse reconstructs every original byte and hash. Missing/multiple anchors, drift, unknown source forms or wrong formats fail closed. The original Buffer/input object is not mutated.

Every import, export, other statement, argument, cwd handling and mode expression remains unchanged. In particular, `import_peer` and its other callers are not intercepted. There is no facade, resolver override, filename fallback, renamed Vite config, caller/stack/name filter, generic Root/Vite transform or installed-package edit. Physical Kit/Vite files remained at their original pinned hashes through final verification.

Root authors its adapter, paths, compiler and experimental options inline in `sveltekit(...)`. Renaming the config to force Svelte-config fallback is unsafe because it would lose those options. Root `vite.config.ts`, its two literal `extends: './vite.config.ts'` entries, and all those inline options remain untouched and unevaluated. Existing future private transforms remain exactly cache/connect-only for client and cache-only for server; their complete inherited inverse assertions passed. No new private configuration exists because neither new candidate has been staged.

Choosing runner explicitly is an **operational loader choice**, analogous to an explicit CLI option. It is not a claim that default bundled-loader behavior or all dependency behavior is identical.

## Registration, namespace and process boundaries

Requiring `kit-config-runner-hook.cjs` is inert: no registration, filesystem read, marker creation, framework/config evaluation or child launch occurs. Static binding literals do not load the listed packages. `install()` is the only production registration path and requires the actual pinned Node/API, owned context, canonical private directory, package names/versions and exact source/manifest/interface hashes.

The guard's entire added block is:

```js
// Own context is validated before requiring/registering the inert Kit load helper.
if (require('./kit-cli-context.cjs').accepted(__dirname, __filename, process)) {
	require('./kit-config-runner-hook.cjs').install();
}
```

It precedes CLI framework loading. The pure preload-context predicate checks the existing accepted direct-CLI/worker shapes: private cwd and candidate marker, pinned Node/version, exact guard-only direct `execArgv`, exact NODE_OPTIONS guard and existing run marker, allowlisted installed direct entry, or the accepted worker entry with the unchanged suppress-warning/condition flags. Client admits only its three existing direct CLIs; server also admits its existing Drizzle entry. This does not replace or weaken the full frozen-record fork policy. Workers gain no additional Node flags or launcher exception.

Unowned parent/SDK/SOURCE contexts do not activate or require the hook. The future parent loads only the separate **read-only `kit-activation.mjs`** after sync; that module imports no hook implementation and registers nothing. Driver import/SOURCE paths do not reach this dynamic read. Native helpers and SDK paths receive no hook import or new parent `--import`/preload. No Root environment spread, credential key, additional helper process or package dependency was introduced.

The hook registers **load only**, never resolve. It matches the exact pinned canonical Kit file URL, with canonical-realpath alias checking. Queries, fragments, encoded/dot/symlink aliases of that same target reject instead of bypassing instrumentation. Unrelated URL loads forward the original arguments and return the **identical unmodified nextLoad result**; unrelated modules are not rewritten. For an accepted exact target, `nextLoad` is called once, the actual result must be `format:'module'`, and only `source` is replaced; all other result fields are preserved. Forwarded nextLoad errors remain errors; there is no silent unpatched-target fallback. A recording failure becomes a fixed safe hook failure and sets CLI failure status. Registration is retained until the owned CLI exits; actual mock registrations deregister in `finally`.

### Exact guard and driver inverses

`remediation-deltas.mjs` requires each delta to occur exactly once. Removing the guard block above and reversing the operational UUID substitution reconstructs each entire immediate-parent guard byte-for-byte. Thus the original spawn/exec protections and fork-record bodies are unchanged, including each variant's previously accepted browser-fallback denial.

The sole added driver line, inside the existing command helper after successful CLI close/group finish and zero-exit checks, is:

```js
   if(key==='sync') (await import('./kit-activation.mjs')).verifyActivation(dir,child.pid);
```

Removing exactly this line and reversing the operational UUID reconstructs each complete immediate-parent driver. No argv selection, scheduling/defaults, assertion, timeout, retry, pool, SQL/cleanup body, output ownership or final acceptance sequence was otherwise changed. Server `pins.mjs` only additionally requires the exact immediate 531-entry parent, while keeping both existing historical-parent checks; its full supporting inverse also passed. Client `pins.mjs` differs from its parent only by operational UUID.

## Private durable activation evidence and future acceptance

Only an actual successfully transformed target load in an owned future CLI attempts to create:

`D/kit-runner-activation-<actual-PID>.private.json`

There are **no such production markers in either prepared candidate**. The writer is fixed to its own `__dirname` and actual process PID. It records only schema, candidate ID, PID, original source hash and patched source hash—no source text, raw error, argv, environment, URL, DSN or credential.

Creation is exclusive/NOFOLLOW **0600**; descriptor/current-UID/single-link/mode and named-file device/inode checks apply. Exactly one full Buffer write must return the exact safe-integer byte count, followed by file fsync and close. The owning directory is opened/identity-checked and fsynced too, making entry durability part of success. Short/invalid writes, identity drift, any write/fsync/close failure or a duplicate file veto success without retry or deletion. Partial evidence is retained, never adopted as success.

The parent reader uses NOFOLLOW, named/held identity and privacy checks before and after the read, exact byte-count/stability checks and exact canonical JSON bytes for the expected candidate, actual sync PID and both hashes. Missing, unknown, partial, malformed, wrong-PID/ID/hash or unstable evidence fails the command and hence the future invocation. Mere sync exit zero or assumed hook activation is insufficient. File/directory durability failure is fatal, not an excuse to omit evidence.

This proves **source-load instrumentation activation** if eventually observed. It is not evidence that this preparation ran sync or that every subsequent nested resolution succeeds. No production activation file was fabricated in preparation; evidence fault tests use injected IO. Real private-FS tests described below are the inherited output-boundary fixtures, not an actual hook/CLI run.

The exact post-execution package/scope-container validator is unchanged. No `.vite-temp` exemption, deletion, chmod repair or container-layout relaxation exists. If another consumer still creates that entry during a separately authorized run, the existing strict gate must still fail and retain it.

## Preserved runtime, Native and database ownership

The client retains all eight passed Native88 helper files byte-for-byte (also verified through the immediate parent's historical lineage):

| Client Native helper | SHA-256 |
| --- | --- |
| `native-runtime.mjs` | `c34874aeaa162f962c47fce941245cf5cbfadd7d3d9bd6a8c3613a74981327c5` |
| `early-child.mjs` | `31425dc790831f7b60f66b9ccd589c32a16dcb04dad195f6be4a00d0e2f5c235` |
| `isolated-e2e-lifecycle.ts` | `ec3a57a7b9dcb72e7b7e98db4a1ba82120b249c02308a36fbb45f7137ecea438` |
| `isolated-e2e-transport.ts` | `67ed25098de204fab647d90ecf264fd69d006565ac65e3db9aa535238f28a7bf` |
| `chromium-loader.mjs` | `6ae0f545b07346b23cc420c3d18e4d5dd906412c35bcb8f189d70778c07fb3bb` |
| `public-entry.mjs` | `45af283a76a4cdbd1ca4495208db4d2749fc788542a78d3df454d6a63de8082d` |
| `diagnostics.mjs` | `b18d4987b65b108e151a654fc07ecd42d58be6607067ca0a596f6f72c2ee9a4b` |
| `entry-gate.mjs` | `d2a753b0f8f274ba076286393b4da719a1ae4f9f9507c2cc61f4473309064e2f` |

The early retained PID, BrowserServer API identity/close, exact owned group, creation-time native HTTP close, **all accepted/upgraded sockets**, all handles/startup slots and startup/observation certainty remain a conjunction. Neither browser exit nor empty processes nor HTTP close alone substitutes for it. Initial logging failure still cannot suppress shutdown, and uncertainty still vetoes success. Native/SDK runtime compatibility was not exercised here; the historical native binary remains provenance-only and was not read or probed.

Selected server preservation bindings:

| Unchanged server implementation | SHA-256 |
| --- | --- |
| `runtime.mjs` | `58d7ed59dac88d792bfe1d99b67cf7abadcd58b2137fcfd9419ede1d6b217c0b` |
| `ownership.mjs` | `db5d1e04cb1b684c141cae0152f5c14ee3f8fea7e11eff92938e153d91563e29` |
| `private-output.mjs` | `86edef20a36a3d9fe41e20a21ffc0bbabd0f34c2a92b3f60f871421326a1ff5b` |
| `observer-policy.mjs` | `ffbd454e0128e5aa66248224b425f4eb1d7bb4cce2212ab08a0994593f08cedd` |
| `server-reporter.mjs` | `c0641aa96133011b8375bab117e40f3cfc2cc354a6503e3f3021a9b5b783a4de` |

Server full-byte/fsynced CREATE intent, pending/global-unknown-ack cleanup veto, OID/owner/comments/current-session checks, plain DROP and shutdown-after-logging-failure bodies are untouched. Scoped private-output mask/descriptor checks and actual raw observer counters are untouched. JSON-only/observer-join intermediate evidence still cannot alone establish final server PASS.

Client remains no-SQL, with its unchanged future fake/nonreal credentials and both Hyperdrive overrides at **127.0.0.1:1**. Its complete launcher/browser environment and existing capability key remain unchanged apart from operational UUID values; no new credential key was added. Server still requires separately authorized explicit maintenance input and does not gain role/credential isolation. No such input was read or used.

## Additive installed direct-entry and hook/interface pins

The old 519/531 qualification is preserved: owning manifests were covered, but these direct entries were not individual members of those old manifests. This report does not rewrite that history. Both new manifests now individually include every relevant current direct CLI entry and local plugin, verified against the immutable safe historical records and known hashes, rejecting drift without repair:

| Direct installed file | SHA-256 | New coverage |
| --- | --- | --- |
| Vitest 4.1.10 `vitest.mjs` | `39db22f579acf5639bbb17a261408debbde03f4692c0c439e77e7f13aeba74d6` | Both |
| Paraglide 2.23.2 `bin/run.js` | `2239f1d676e39c535982e82ac7c56d735e8b8d5b229dd060f547f848441d2975` | Both |
| SvelteKit 2.70.2 `svelte-kit.js` | `9d2634a3aee36b0fa55994afe3bb143443f78fd4572d4e673962f1f9551689df` | Both |
| Local message-format 4.4.1 `dist/index.js` | `7776febfd7000276e434ca32ccf4ca826c00dc94bee1f295c0bb716d6e9e7451` | Both |
| Drizzle Kit 0.31.10 `bin.cjs` | `44f5420e63c88e13e750f5233878b054e262c3223bd94eabf6ac05b2ae77abd7` | Server metadata only; not invoked |

All **4 client / 5 server** entries are additive relative to the immediate parent manifests. Full canonical paths are retained in `preparation.json`, `directEntryPins` and `files`. The old staged installed-CLI/plugin records themselves were not copied as new stage evidence.

`hook-bindings.json` and the identical embedded helper literals additionally bind Kit's owning manifest, public export source and core/config source; Vite's owning manifest, public node entry and loader chunk; and the Node declarations' manifest and `module.d.ts` public synchronous-hook interface. The actual new files contain these hashes:

| Installed hook/interface binding | SHA-256 |
| --- | --- |
| Kit package manifest | `8ba83f64a5b1b99b54d93060de93dc17e8b5c215b139838d34940da191783f46` |
| Kit `src/exports/index.js` | `ebada8fb940a7ebf75abfef7564150ad4b7f7c799ce8b50bb23eeba439034a9f` |
| Vite package manifest | `3baf6fb19ca2a2da0b739d984620e2c9d4aeba83d5ac68da9bacfb37d43afd61` |
| Vite `dist/node/index.js` | `c7ea52906f843318d7971209ce62bd24bab60590275e8f415c5564fa35cb82dc` |
| Vite `dist/node/chunks/node.js` | `2b4bf92e357f655bbcc69e08c4a6dd187ef1068412afd65bae9180f687b36912` |
| @types/node package manifest | `a4d29a0f9a3b45be30a130591091ea1f7707d4193489960ef4ee98f35375a4e9` |
| @types/node `module.d.ts` | `418f34087d52d001e2688a6282a5de9bf583ff771ed5546af0ae36e4f60a458b` |

This is bounded direct-entry/source/interface integrity, **not** whole-transitive-graph integrity or runtime behavior proof. No package was installed or eagerly evaluated.

## Actual permitted checks on final sources

Every listed suite below was actually rerun using the direct pinned Node executable with `--experimental-transform-types`, under `env -i PATH=/usr/bin:/bin`. There was no `node --test` child runner, candidate child launch, Vitest/Kit/Vite/config evaluation, SDK runtime import, SQL or native/browser operation. Mock original spawn/fork methods are functions, not actual OS launches. The manually launched direct Node fixture/syntax processes are the permitted preparation checks, not suite execution permission.

| Candidate / suite | Actual result |
| --- | --- |
| Client `client.guard-test.mjs` | **162 PASS** |
| Client `fork.guard-test.mjs` | **71 PASS** |
| Client `artifact.guard-test.mjs` | **50 PASS** |
| Client new `kit-hook.guard-test.mjs` | **98 PASS** |
| **Client fixture total** | **381 PASS**, zero fixture failures on sealed sources |
| Server `refs/policy.guard-test.mjs` | **71 PASS**, exact historical reference assertions |
| Server `refs/server.guard-test.mjs` | **73 PASS**, exact reference baseline, including its explicitly legacy JSON positive |
| Server `refs/journal.guard-test.mjs` | **106 PASS**, exact reference intent/ownership/cleanup faults |
| Server `observer.guard-test.mjs` | **92 PASS** |
| Server `server-observer.guard-test.mjs` | **48 PASS** |
| Server `private-output.guard-test.mjs` | **67 PASS** |
| Server `lineage.guard-test.mjs` | **6 PASS** |
| **Server inherited/reference subtotal** | **463 PASS**, actually rerun, not merely attributed |
| Server new `kit-hook.guard-test.mjs` | **98 PASS** |
| **Server fixture total** | **561 PASS**, zero fixture failures on sealed sources |
| Client / server syntax | **35/35 / 46/46**, zero failures, including retained reference assertion sources |
| Client / server actual `verifyPins()` + preparation checks | **82 / 65 check groups PASS**, complete 565/591 manifests verified; native binary skipped as provenance |
| Final recursive private audit | **Client 62 regular files / 2 directories; server 128 regular files / 6 directories**, all 0600/0700, UID-owned, regular single-link files, no symlinks |
| Shared full-byte comparisons / Git ignoredness | **11 shared files identical; both ignoredness checks PASS** |

The 98-case suite covers exact actual Kit-source/inverse/hash checks without evaluating it; string/Buffer and unknown source forms; missing/multiple/repatched anchors; format/hash drift; nextLoad count, identity, result fields and exceptions; target query/hash/encoded/dot/realpath aliases; non-target namespaces; import inertness; accepted/rejected CLI/worker markers and flags; guard ordering/no helper calls on rejected or parent contexts; API/version/path/hash/install faults; strict write/fsync/close/directory-sync/identity faults; missing/truncated/unknown/wrong-coordinate activation records; parent reader's no-hook boundary; driver/guard whole-file inverses; and unchanged Root inline config/two extends.

Its **real Node 24.22 `registerHooks`** case loads only three self-contained new private mock ESM sources: an exact-shaped mock resolveConfig module is virtually transformed, an unrelated mock remains unmodified, and a third mock remains unmodified after deregistration. Explicit/default mode behavior, other exports and query-alias rejection are checked. Registration is deregistered in `finally`. No real Kit, Vite, SDK or configuration module is imported under these hooks, and production `install()` is exercised only with injected context/IO/API mocks.

All inherited assertion bodies are preserved with full-file inverse checks, not weakened. Supporting fixture adaptations are narrowly enumerated in `verify-preparation.mjs`: UUID substitutions; read-only historical filename-inventory coordinates instead of copying old inventories; sandbox dirname/cwd values for the newly validated preload context; stripping the exact new guard/driver block before older whole-file inverses; and injecting the new read-only activation gate in the existing fully mocked extracted client executor. Server reference assertions themselves remain byte-identical. These reference fixtures test their inert reference infrastructure, not a server execution or new production acceptance result.

### Retained preparation defects and provenance limits

1. The first new hook fixture assumed `extends: true`; Root actually has two literal filename extends. That assertion failed before the real mock-hook case. Only the fixture assumption was corrected; `kit-hook-check.private.log` retains the failure, and subsequent checks passed. No Root config edit occurred.
2. Self-review found that the provisional parent evidence reader imported the hook implementation even though that import was inert. This violated the stricter **parent must not load the hook** boundary. The reader was separated from the hook implementation, a regression check added, and every fixture and syntax check rerun before final sealing. The narrow driver line and guard deltas did not expand.
3. Provisional, never-approved manifests remain as `pins.draft1.reference.json`: client SHA `9280edbdcd613a7f1f3e4e789927f6b0dbcdaad8db442fd894c06c3eede32a8e`, server SHA `8bdd609ff08629a617711d835fb5aa5d39add50970acbc72c0a42dd0a25a8296`. They describe superseded draft hashes, are **not current manifests or permission**, and were retained rather than deleted. Only the final `pins.json` identities at the top bind the handoff.
4. Some newly authored infrastructure sources initially had 0644 modes inside the protected 0700 new draft directories. Only these new draft files were set to 0600 before sealing; no secret content was present, no old evidence was chmodded, and no runtime artifact/container validator was relaxed. The complete final recursive audits passed. This is not a claim that every intermediate draft creation used 0600.

Authoritative final-source captures are `D/<suite-path-with-slashes-replaced-by-hyphens>.sealed.private.log`, `pin-generation.sealed.private.log`, `pin-verification.sealed.private.log`, `syntax.sealed.private.log` and `syntax-summary.sealed.private.json`. Earlier attempt/final-named captures remain historical preparation records; use **sealed** captures for these final hashes. Server `private-output-fixtures-*` directories retain only newly created private mock-output fixtures, not suite/runtime evidence.

## Remaining unproven scope and next action

No new coherent SOURCE manifest/InputSHA was captured; no `sourceState(ROOT)`, source copy, workspace, stage receipt, execution release/consumption, run record, production activation record or runtime cache exists in either new candidate. No whole-Root source-stability claim is made while other writers may work. Hashing explicit infrastructure/dependency metadata and the existing permitted Root-config inverse fixture is not a broad Root capture.

Actual Kit/Vite nested execution under these guards, sync success with the inline authored options, provider/worker integration, platform file-and-directory fsync behavior in the real CLI, absence of new `.vite-temp` after a run, and native/direct-transform caller compatibility remain **unproven**. Pure faults, real mock hooks and unchanged helper bytes cannot substitute for that evidence. The original strict gates remain responsible for catching any future discrepancy; there is no retry/fallback authorization.

No actual child spawn/fork through candidate APIs, CLI generation/compile/sync/build, SDK/browser/native/app/API, SQL/admin/database connection, role/DDL/migration/fixture operation, credential discovery or `.dev.vars` read, package manager/install, release generation or commit occurred. Old workspaces, source/run evidence and `.vite-temp` were never mutated. Server/all-21-PG/full/E2E scope is still unrun by this work. Parent-reported Root data/browser dispositions were not re-exercised.

**The immediate next step is independent review of these exact final sources/pins—NOT staging, a client retry, server execution or SQL permission.** Any later proposal still needs all relevant source/document writers released, a separate fresh exact-candidate SOURCE release and coherent new staging, independent inspection of those new artifacts, and only then a distinct fresh release for **ONE** appropriate subset invocation. None of those future permissions is supplied here; PostgreSQL credential approval is separately pending.

**UNAPPROVED. Canonical report writer ownership is released at this handoff; no further writes, staging, runs or follow-ups are scheduled.**
