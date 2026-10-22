# Actual Root5184 card-ordering precondition check — round 8

**BLOCKED / multiple-card relative ordering and collision remain UNVERIFIED.** Actual normal application read-only verification on **2026-10-18, 19:54–19:57 UTC**, exclusively **http://localhost:5184**. The exact authorized disposable conversation has **zero active cards**, not the required two. No ordering experiment was attempted. No fixtures were created to force coverage.

## Scope and actual baseline

Read AGENTS, development/frontend conventions, conversation-administration guidance, browser-automation skill, canonical ticket 13 and rounds 6/7. Used saved CLI identity verified live as **themis_user_1**. Exact target:

`/o/demdis/admin/conversations/ui-verification-2026-10-17-disposable`

Normal inventory, full document reload, and final inventory independently show:

- Conversation **UI verification canonical final**, description **Round2 no-JavaScript progressive POST**, **Open**, **English**.
- **Configured cards: 0**, **No special cards**, **No positioned special cards**.
- Active IDs/order/steps/types/content/answered-state inventory is therefore **empty**. There is no active pair or complete UI undo path to evaluate.
- The only existing card link is under **Archived**: **C = `1232556a-b896-4923-a927-65bd366c51c2`**, `#1 · Disposable canonical question edited`.
- C's canonical detail and reload show **Single select**, **Archived**, the original question and First/Second labels, **2 recorded answers**, **First=2, Second=0, blank=0**, and both original answer rows/timestamps. There are **0 details editors, 0 archive forms**, and no named editor fields. An archived step is not editable/exposed here; the historical step-1 proof remains round 7, not a new editable-position observation.
- Access and its reload show **Members with conversation-scoped access: 0**.
- All seven captured owner documents have **lang=en**; no language/preference mutation or actor switch was needed.

The full inventory reload screenshot was independently opened and visually inspected. This is actual server-rendered application behavior, not source-only inference, mock responses, synthetic DOM or a test-only endpoint. No participant flow was entered, avoiding participant creation/response side effects.

## Actual HTTP versus serialized action status

Successful capture contains **seven document GET responses, HTTP 200**, not action submissions. **Envelope kind: HTML document; serialized SvelteKit action kind/status: not applicable.** No POST, remote ordering command, serialized success/error/409, accepted ordering mutation or collision response exists to claim.

The browser responses did not expose a request-ID header. Safe IDs below come from the normal unified `dev-cli logs` server events correlated by exact path/time:

| Actual request | HTTP | Safe request ID |
| --- | --- | --- |
| GET target `/flow` owner baseline | 200 | `c6587ab5-9df8-48b1-9e81-f21f28e64d99` |
| GET target `/flow` full reload | 200 | `c9a4e718-8428-4a48-997c-4548b38ab129` |
| GET target `/flow/C` | 200 | `bec2e50e-e051-4442-bad8-7b177cc1e319` |
| GET target `/flow/C` full reload | 200 | `a55a1e2b-a70a-478e-9254-88e3dd8b6fe7` |
| GET target `/access` | 200 | `6989f3d1-eaa6-4f8b-a7ae-be4907224112` |
| GET target `/access` reload | 200 | `668ce490-91b4-4c1c-b93c-f6f83a166a54` |
| GET target `/flow` final | 200 | `3b6c7d2e-7bfe-4067-a0f6-4f025def9614` |

Additional Access GETs were logged; no mutation follows from them. The filtered normal target log window has **14 server events, all GET: 13 HTTP 200 and 1 HTTP 303**, zero target HTTP 403/409/500. No natural server 500/structured exception was encountered; no HMR explanation is asserted. Runtime log query returned zero records in this window, not a broader warning-free certification.

### Evidence-helper limitation, not application ordering failure

Initial direct CLI browser open/snapshot successfully showed the empty owner inventory. The first attachment helper then reported an agent-browser daemon-version mismatch/restart. Its first target GET lacked injected browser authentication and received **HTTP 303** to ordinary sign-in; waiting for the owner heading timed out. Request ID **`a0e8517e-6525-4a31-a7ea-c1b5f3e1ab26`**, **19:55:19.503Z**. No domain mutation occurred. The timeout and first capture are preserved privately.

The read-only continuation consistently used the existing Node/local-binary PATH and first performed CLI **browser open** to inject saved authentication before attaching to that same worktree-scoped browser. It then captured all seven successful owner documents and closed the browser. There was no login as another actor, cookie-file inspection, domain request replay, ordering retry, independently launched test browser or new application stack.

## State preservation and disposition

**Zero domain mutations.** Restoration was unnecessary: empty active inventory/order, C's archived state/history, conversation labels/Open state, English document and zero scoped grants all remained unchanged in before/reload/final presentation. **C was not unarchived, deleted, recreated or otherwise mutated.** Round 7's archive/history proof and explicit retain exception remain intact; round 6 remains historical single-card placement evidence only.

The required real two-card move/step collision, observation of the other card's canonical relative position, persisted ordering reload and UI restoration are **not executed / not accepted**. The absent existing active disposable pair is the blocker. Do not substitute the empty-order reload or historical single-card step change for that gap. No source trace of a proposed mutation was necessary once the mandatory fixture precondition failed. No broader fixture hunt or non-disposable conversation modification was performed.

## Artifacts and ownership release

Private ignored evidence: **`.dev/verification-2026-10-18-round8/`**, directory mode **0700**, files/captures **0600**:

- `inspect.cjs`, `inspection.json`, `initial-helper-failure.json`.
- `inventory.png`, `inventory-reload.png`, `archived-detail.png`, `archived-detail-reload.png`, `access.png`, `access-reload.png`, `final-inventory.png`.
- `logs.cjs`, `final-server.json`, `final-client.json`, `final-runtime.json`, `log-summary.json`.

No saved auth file, cookie, token, credential header, environment value, raw capability endpoint or invitation URL was printed or copied to evidence. Existing CLI implementation was invoked directly as `node --import tsx scripts/dev-cli.ts` with target 5184 and existing local binaries because the shell `./dev-cli` wrapper invokes forbidden pnpm. No package-manager command/install, SQL/DB probe, provider/queue/email action, source/config edit, fixture creation, archive/delete, structural edit, participant vote/response, policy/grant mutation, test suite/E2E/server-unit run or commit.

Final live CLI identity **themis_user_1**, final document **English**, grants **0**. CLI returned **Browser closed**. **Normal Root5184 browser/saved-auth/CLI ownership explicitly RELEASED**; the saved identity is retained, not revoked or transferred. No further browser commands after closure. Final read-only Root5184 liveness check returned **HTTP 200**; **normal Root server left UP**, no server start/stop/replacement. No contact with 5173/5183 or separate native-smoke browser cleanup.

**Conclusion:** read-only precondition and preservation verification complete; ticket 13 multiple-card ordering/collision runtime gap remains **BLOCKED / UNVERIFIED**, not a pass or all-ticket/full-suite acceptance.
