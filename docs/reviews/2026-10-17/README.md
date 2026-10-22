# Application review — 17 October 2026

Implementation tickets from two walkthroughs. Each ticket records the problem, final direction,
acceptance checks, timestamped evidence and open decisions. **No application changes are made here.**

**Read first:** [decision trail / rejected and deferred ideas](DECISIONS.md) ·
[implementation boundaries](IMPLEMENTATION.md) · [recordings and playback](sources/README.md) ·
[review method and coverage](REVIEW-NOTES.md).

## Current implementation progress

### Latest evidence disposition — full-run FAIL/retest active; E2E remediation

**LOCAL 0022 remains APPLIED / SCHEMA_READY YES.** The reviewed local exception preserves
1,914,673 old rows / 50 tables and 22 old ledger rows, with correct 23rd timestamp 1792324623459. Only 5184 paused 19.738s/resumed finally; 5173/5183 untouched.
**0006 provenance remains unresolved**; no staging/production/future-migration waiver.

**Localization residual fixer 2c806b4d RELEASED:** all five copy findings and both typed
flow-link resolve fixes completed. Seven IDs / 42 entries in three existing domains bring totals
to **220 added IDs / 1,320 locale entries**, including prior 34 Account IDs; **1,633 globally
unique English IDs**. All **200 available registered catalogs** have key/placeholder parity;
four development locale files remain intentionally baseline-absent. Do not infer literally 1,633
entries in every locale. Fresh compile PASS; check **0 errors / 4 baseline warnings**;
**17 server tests / 3 files PASS**; scoped ESLint/Prettier/diff PASS.
The original audit's two lint failures and initial postfix route-group miss (caught and corrected)
remain historical evidence, not current copy/lint blockers.
Native-human wording review **not performed**: a translation-quality caveat, not a newly imposed
external approval requirement. [Audit and actual POSTFIX evidence](working/localization-finalization.md).

**Independent settings review 47e2b183:** **8 Chromium PASS**, no new ordinary-path data-loss,
duplicate-submit or stuck-pending defect found. Pending descendants are inside an inert fieldset;
DOM disabled/busy tests do not certify focus recovery or AX announcements.
Writer C's separate 30 Chromium / 57 server runs overlap; do not sum.
**47e2b183 is NOW the sole saved CLI/auth/browser owner**, explicitly authorized on **5184** for
English/Slovak document-lang smoke, real settings POST hold/failure/retry/no-JS, new-schema
surfaces and runtime review. Earlier closed/unowned browser status is historical.
No other agent may use that shared browser/auth. Results pending; expected report:
`working/ui-runtime-verification-round3.md`. [Bounded review](working/settings-pending-review.md).

**First complete post-localization run 6b848e7d DONE / FAIL:** **176 expected = collected =
executed files**, **1,040 PASS / 1 FAIL / 0 skip**. Server: **140 files / 942 PASS / 0 fail**;
Chromium: **36 files / 98 PASS / 1 fail**. Real-PG subset **20 files / 100 PASS / 0 fail** is
included in server totals, not additive. All **53 untracked selected test files** executed.
Snapshot **1,241 files**, SHA-256
`311f0fc843ffe7843a8513dc8ceff2424ad489b7add2153e6d312e5082012879`.
Both first-run owned DBs cleaned; no owned process groups remain.
[Actual full-run report](working/full-unit-post-localization-verification.md).

The sole failure is `invitation-consent.svelte.spec.ts:22`: obsolete standalone exact
`Test organization` locator; retained DOM correctly includes organization AND role in a localized
paragraph. Coordinator inspected UI/English messages/test and strengthened **only the test assertion**
to the full visible exact organization-and-role paragraph; no application fix needed.
6b is authorized for focused **3 consent tests + ONE fresh all-176 retest**, **currently RUNNING,
not yet green**. Historical pre-localization **172 files / 997 tests: 987 PASS / 10 FAIL / 0 skip**
remains unchanged. Prior serial warm/cold Chromium passes and independent replay **48 PASS / 9 files**
remain scoped evidence, not additive or a flake exemption.
[Original full-suite history](working/full-unit-isolated-verification.md).

**Worker 5dea completed:** whole lint PASS; target assertion formatting PASS after only a
three-line wrap, AST identical/all other worker bytes unchanged. **Whole format still FAILS**
only four exact-HEAD baseline files: algorithm, flatten, test_exploratory_execution, test_snapshot.
New whole default pytest **98 PASS / 15 real-PG opt-in SKIP in 2.01s**, PG variables unset/no DB.
Independent **16 real-PG publication/rollback PASS** still stands; separate scopes, not additive.
No new formatting regression; no blanket all-format PASS.
[Format provenance](working/worker-format-provenance.md).

**First approved E2E attempt 0318475e EXECUTED ONCE / FAILED BEFORE TESTS.**
All **30 reviewed hashes matched**; exact approved command ran. Vite:oxc config loading failed
because the **private `.svelte-kit/tsconfig.json` was missing**. **0/19 source-defined cases executed,
0 projects started**; this is a harness/build failure, not 19 business-test failures.
**No DBs created/migrated/seeded/dropped**; Wrangler/Hyperdrive/browser native-runtime proof
**NOT REACHED**. Private workspace removal confirmed.
[Actual first-attempt report](working/isolated-e2e-execution.md).

**One-attempt authorization CONSUMED; current HARNESS REMEDIATION / REVIEW GATE.**
031 added private pre-Vite `svelte-kit sync` + i18n compile in its filtered fake pre-DB environment,
with order guards; now finishing a narrow `eslint.config` override for ONLY the legitimate
CommonJS `--require` preload's three require-imports errors; `runtime.cjs` bytes unchanged.
No actual second preparation/build/E2E run. Renew independent safety review **and explicit second
authorization** before another attempt; new guard results pending. Prior **31 safety guards PASS**
and edac0e71 approval apply to the old reviewed hashes, not automatic approval of remediation.
[Historical final safety review](working/e2e-final-safety-review.md).
All six authored/static-pass placement cases remain unexecuted; HTTPS-loopback, origin denials,
mounted-disable, source/report-return and other case gaps remain.

**Cloudflare 42f4bab6 AUTHORIZED / RUNNING preparation**, no actual suite result yet:
private crypto smoke + prototype DO snapshot/newer/stale/WS-update suites
(`pnpm test:cloudflare:web`, `pnpm test:cloudflare:conversation-live`).
Both Hyperdrive bindings explicitly target unreachable `127.0.0.1:1`; dummy private
`.dev.vars`, private HOME/XDG/cache/storage, no providers or SQL/admin permissions.
Private sync/compile and test-mode optimized build if needed are authorized.
Expected report: `working/cloudflare-runtime-verification.md`.
Earlier 23386e09 preflight remains inspection only; no queue/Hatchet/Python-live claim.

**Remaining application gates:** actual current full tests; English/non-English runtime and
focus/AX qualifications; private build/Cloudflare/E2E execution/cleanup proof and case coverage;
worker-backed report flow and real queue only where required by acceptance (not a new policy gate).
Whole-data nonvoter and ticket 21 rolling-versus-frozen own-source publication questions unchanged;
ticket 21 publication unimplemented. **No ticket Done; coordinator ORCHESTRATOR ONLY.**
Counts overlap; never sum. Completion summaries are not acceptance.

### Prior incremental dispatch notes — historical, superseded above

**Start with [the current status matrix and testing gates](working/implementation-progress.md)**, superseding older execution-ledger statuses. All 23 local tickets now carry implementation/review, focused-test evidence and remaining acceptance gates. **None is signed off as done.**

- [Round-3 full independent findings/challenger verdicts](working/implementation-reviews-round3.md) preserve confirmed P2s and clean bounded scoped/provenance review.
- Clone tester `c22a8d43` authorized consistent READ-ONLY dump of original, restore/migrate ONLY a fresh owned clone, preserving old hash; no original writes. Real-cohort PG tester `d239` owns a separate fresh DB for source-filter/frozen proofs. Both pending; schema-dependent runtime blocked. Runtime tester `fed7` remains sole browser/auth owner.
- Independent reviewer `e1d1b3bc` **FIX CONFIRMED, no new defect** for five fixes: HTTP invitation/directory guard; expired resend/new link; legacy disable/rotation without broadening; truthful public-distribution warnings; frozen rating labels escaped/backward-compatible. Independently **139 focused passed (128 server/SSR + 11 Chromium), 15 DB tests skipped**, plus four installed resolver round trips. Not additive to owner runs. Real DB/browser gates remain; callback excluded (b319 37 focused pass; independent integration rerun pending).
- Integration tester `72` resumed pnpm check + previously failed focused regressions. [First pass](working/integrated-checks.md) remains historical FAIL: five check errors and three server-test failures; second-pass result not yet reported. Analysis mount has a bounded mocked Chromium pass, not real DB/runtime acceptance.
- Complete offline/frozen Python worker suite **92/92 passed in 9.21s**; Ruff lint passed. Supplemental formatter **FAIL**: algorithm.py, flatten.py, test_exploratory_execution.py, test_snapshot.py; baseline-versus-introduced provenance unclassified, no reformat performed. [Worker verification](working/worker-integrated-verification.md) does not prove real-DB transaction/concurrency or runtime integration.
- **PRECHECK BLOCKED before any writes; 0022 NOT applied; schema-ready NO.** [Executor report](working/local-migration-application.md): historical 0006 applied hash `fb94c073ddb14274430d4216e4ca56d51e239b83524a6b2d859ea2d80ff61940` differs from HEAD `f3014030a87ccc5e2eec11eb1b2ec4d34e736fc5e0aebec012477cab89129a20`, timestamps match. Read-only history investigator `d5ec` found no matching Git blob; compatibility not established. SQL 0022 approval and prior local execution authorization did not waive this gate; coordinator is not rewriting/waiving history.
- Direct HTTP invitation guard owner `309f15bf-186a-46f` completed: **59 focused tests**, including **25 new real-plugin HTTP/API regressions** (not additive); both list-invitations and get-full-organization guarded. Participants/viewers/moderators/scoped members/outsiders denied; owners/admins allowed. Remaining lifecycle/runtime/localization gates still open.
- Safe E2E harness `9f` built; nine mocked guard tests pass, **no DB/build/network/E2E execution**. Proposed harness removes populated fallbacks/hardcoded Hyperdrive/server reuse; hardcoded Sentry DSN blocker being resolved using existing MODE=test build flag in lib/sentry.ts. Final harness needs independent review before execution authorization; no E2E pass.
- **Testing first:** integration/runtime testers and delegated fixes remain active; coordinator only orchestrates. Scope 04/broader localization remains pending.
- Nonvoter cohort and rolling-versus-frozen ambassador publication questions remain open; ticket 21 publication unimplemented. Final integrated/full checks pending.

Coordinator is **orchestrator only**: delegate fixes, update local tasks as results arrive, and test actual behavior. Current runtime is 5184; [latest resume state](ORCHESTRATION.md).

## Suggested order

Start with the independently reproducible defects **15, 23 and 14**, then entry/access **01–03, 19**.
For reporting, establish **07–08 and 11**, then **10, 12–13 and 09**. Align iframe configuration
**16–18, 22** with the runtime fix. Finish ambassador work **20–21** on those boundaries. Apply
**04 and 06** as the affected UI settles. **05** can run as a separate design/overview slice.
This sequence is editorial; ticket IDs are stable references, not speaker-assigned priorities.

## Tickets

| ID                                                         | Task                                         | Scope / qualification                                                  |
| ---------------------------------------------------------- | -------------------------------------------- | ---------------------------------------------------------------------- |
| [01](tickets/01-account-organization-discovery.md)         | Organizations on Account                     | Make existing workspaces discoverable                                  |
| [02](tickets/02-organization-member-invitations.md)        | Member invitation lifecycle                  | Email/link, acceptance, states, resend/revoke; policy details open     |
| [03](tickets/03-role-aware-organization-overview.md)       | Role-aware organization entry                | Clickable summaries, scoped conversations, ambassador discoverability  |
| [04](tickets/04-finish-interface-localization.md)          | Finish interface localization                | Account, organization and ambassador UI                                |
| [05](tickets/05-conversation-overview-action-hierarchy.md) | Conversation overview hierarchy              | Prominent voting/report links; distribution dialog; reduce duplication |
| [06](tickets/06-slovak-opinion-terminology.md)             | Slovak opinion terminology                   | “názor” instead of “výrok”; not a schema rename                        |
| [07](tickets/07-analysis-configure-run-save.md)            | Analysis: configure → run → save             | Keep Analysis separate from Reports                                    |
| [08](tickets/08-shareable-isolated-analysis-state.md)      | Shareable, isolated analysis state           | URL restore/share, back navigation, concurrent analysts                |
| [09](tickets/09-named-report-management.md)                | Named report management                      | Compact list, stable links, edit/delete; history/dialog referent open  |
| [10](tickets/10-opt-in-report-card-output.md)              | Opt-in special-card report output            | Per report, excluded by default; separate from input filtering         |
| [11](tickets/11-cohort-consistent-card-results.md)         | Cohort-consistent card results               | Distributions reflect the analyzed population                          |
| [12](tickets/12-context-preserving-analysis-drilldowns.md) | Context-preserving drilldowns                | Filtered counts/context; canonical details remain distinct             |
| [13](tickets/13-consolidate-special-card-results.md)       | Consolidate special cards and answers        | Canonical detail/results; remove redundant Answers tab                 |
| [14](tickets/14-opinion-list-layout-and-moderation.md)     | Opinion list layout and moderation           | Overflow; moderation in list and detail; no text-editing expansion     |
| [15](tickets/15-settings-repeat-save-and-feedback.md)      | Repeated settings save defect                | Preserve saved values; canonical refresh and success toast             |
| [16](tickets/16-iframe-domain-security.md)                 | Simplify iframe domain configuration         | HTTPS normalization; required exact allowed domains                    |
| [17](tickets/17-iframe-source-and-description.md)          | Iframe source and description                | Required existing source; optional description                         |
| [18](tickets/18-preserve-distribution-provenance.md)       | Preserve distribution provenance             | Verification/invariant across embedded and hosted journeys             |
| [19](tickets/19-conversation-observer-access.md)           | Observer/moderator access UI                 | Role terminology and scoped assignment; outsider flow partly open      |
| [20](tickets/20-ambassador-channel-management.md)          | Ambassador self-service channels             | Verify/polish existing own-channel flow; not a blanket new feature     |
| [21](tickets/21-ambassador-own-source-report.md)           | Ambassador's own-source report               | On demand, locked cohort, one per conversation; sharing mechanics open |
| [22](tickets/22-remove-organization-embed-controls.md)     | Remove redundant organization embed controls | Retain per-conversation iframe configuration/security                  |
| [23](tickets/23-fix-external-iframe-mounting.md)           | External iframe runtime failure              | Diagnose mounting/expansion; do not disable host authorization         |

## Evidence and review limits

- **R1:** 18.28.55 recording, 01:08:52 — [full transcript](sources/recording-1.md), [video](watch.html?recording=1).
- **R2:** 19.52.46 recording, 00:43:14 — [full transcript](sources/recording-2.md), [video](watch.html?recording=2).
- Every one of the **2,062 supplied transcript cues** is preserved. Automatic transcription is often
  garbled; descriptions are English editorial summaries, with uncertainty retained.
- Video review uses contact sheets and selected frames, **not frame-by-frame playback of all footage**.
  The recorded issues have not been reproduced against the current branch.
- Local videos are read-only-use hard links to the supplied originals, ignored by Git. Other checkouts
  need the videos supplied separately; transcripts/tickets/selected frames remain usable without them.
- [R1 primary analysis](working/recording-1-analysis.md) · [R2 primary analysis](working/recording-2-analysis.md) ·
  [Independent coverage audit](working/coverage-audit.md). These retain chronological coverage,
  visual evidence registers and non-task discussion; they are review notes, not extra tickets.
