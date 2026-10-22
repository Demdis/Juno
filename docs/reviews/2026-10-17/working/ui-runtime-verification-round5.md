# Independent UI runtime verification — round 5

2026-10-18. **PASS for the remaining actual-Kit external-focus regression**, English and Slovak. Independent normal-app verification on **http://localhost:5184** after the released `.dev/settings-reconciliation-focus.diff`. **14/14 runtime scenarios passed**, plus four successful manual text-only retries. This is not a new full-suite/build/E2E certification or closure of the historical SSR errors.

## Scope / safety

Read AGENTS, development/frontend/logging guidance, browser-automation skill, round-4 runtime report, settings-accessible-pending and settings-reconciliation-focus. Independently reviewed the incremental patch, current settings submit/focus lifecycle, server action, focused regression tests, and installed Kit `forms.js` / `client.js` ordering.

Sole saved CLI/auth/browser ownership was used only on 5184, with explicit `JUNO_URL=http://localhost:5184`. Invoked the existing Node **24.22.0** executable directly, `--import tsx scripts/dev-cli.ts`, with installed `node_modules/.bin` on PATH; no pnpm/package-manager wrapper/bootstrap/install. Attached installed Playwright through the CDP endpoint returned by this CLI to the **same scoped authenticated browser**. No manual auth-file/cookie/token reads, edits, copying or printing.

Only ordinary UI settings submissions on the existing owned verification conversation were made:

`/o/demdis/admin/conversations/ui-runtime-round3-2026-10-18/settings`

No primary SQL/DB queries, source fixes, generated files, locale strings, migration/grant/seed/job/provider/queue changes, dependency/build/E2E/full-suite work or commits. No unrelated work was reset or overwritten. Outputs are this report and ignored `.dev/verification-2026-10-18-round5/` evidence/helpers. No durable cover upload occurred.

## Actual runtime matrix

Each row ran in **both en and sk**, with assertions unchanged between locales.

| Scenario | Actual result |
| --- | --- |
| Outside control before reply | **PASS ×2.** Hold outgoing POST before forwarding; focus real external account-menu button; forward unchanged POST. Real success, actual invalidation GET, Kit BODY reset, then focus returns to the **same external button**, not Save. |
| Latest outside wins before reply | **PASS ×2.** While POST held, focus account button then actual Statements / Názory navigation link without activating it. Success/reset restores that last link. |
| Outside move during awaited Kit update | **PASS ×2.** Forward POST first; intercept and hold the actual subsequent settings `__data.json?x-sveltekit-invalidated=01111` GET. While Save remains busy/inert, focus account button then Statements / Názory link. Release GET unchanged. Real Kit reset occurs afterward; latest link is restored. |
| Ordinary keyboard Save | **PASS ×2.** Focus actual Save, press Enter, no outside intent. After real backend success/canonical refresh/reset, activeElement is the same form's Save button. |
| Failed request + outside focus + selected file | **PASS ×2.** Hold then browser-locally abort POST. Outside account focus remains; localized alert appears, controls unlock, exact selected file/input stays connected and identical. |
| Failed request + ordinary focus | **PASS ×2.** Browser-local rejected POST leaves mounted form and localized error; Save keyboard focus is restored. |
| Real navigation/unmount while pending | **PASS sampled ×2.** Open actual account menu and activate Account / Účet while POST is held. Forward original POST after Account navigation: HTTP 200/action success, page stays Account, activeElement BODY, no old-settings focus call in observed trace. This is the navigation-before-response branch, not exhaustive teardown timing. |

All fourteen scenarios additionally checked actual Chromium CDP accessibility exposure during pending: localized **Saving… / Ukladá sa…** StaticText and an exposed polite/atomic region outside inert form controls. Zero sampled form controls remained unlocked. Disabled submit click plus `requestSubmit()` during each held request still yielded **one intercepted POST**, not two. This is AX-tree evidence, **not screen-reader speech certification**.

After each of the four failed-request scenarios, removed interception, deliberately reloaded to discard any unsent local file, then manually saved the unchanged text through the real server. All **four retry POSTs returned HTTP 200 / action success**, no alert remained, and controls unlocked. These are **text-only retries**: not a new successful-file retry/upload-consumption claim.

### Real backend / canonical reconciliation, not a mock

Success requests used `route.continue()`, never `fulfill`, fabricated JSON, substituted form callbacks, component-state replacement, or rewritten response data. The only success-path instrumentation was network delay plus a transparent focus-call recorder that calls the original `HTMLElement.prototype.focus`. The existing app and installed Kit executed the real `update({ reset: false })` path.

Each mounted success submitted surrounding whitespace on the owned description. Completion reconciled to the server-trimmed canonical description; later settings navigation/reload retained the canonical original. The actual server event stream records **14 settings POSTs**, all HTTP **200**, each with `outcome.action=conversation_settings_updated`: ten scenario successes including unmounted saves, plus four manual retries. The four explicitly aborted requests did not reach the backend. Full IDs/outcomes are in `settings-request-ids.json` and `final-server.jsonl`.

Representative real POST IDs:

- English outside-before-reply: `5957b43b-7383-439a-8a98-11ce77f34f5f`.
- English during-invalidation: `38ccb006-d240-4f3a-90f5-3c6f14f4bda3`.
- Slovak outside-before-reply: `40c6dc2e-802e-4700-94ca-54682515a6e5`.
- Slovak during-invalidation: `1dcc5506-9716-41cf-a300-d57da9586a0e`.

`results.json` contains DOM-identity comparisons, actual response type/status, intercepted GET paths, AX nodes, screenshots references by scenario naming, and complete per-case focus stacks. In both locales, actual stacks show:

1. installed Kit `fallback_callback` → `applyAction` → `reset_focus` → **BODY.focus**;
2. settings callback finally → **intended outside target.focus**.

The during-invalidation cases focus the target **after POST success and inside the awaited default update**, proving that sampling only at callback entry would not satisfy this acceptance. No Kit monkeypatch or simulated BODY reset was used in this runtime pass.

## Source review / limits

The released incremental source tracks last outside HTMLElement via declarative document `focusin` throughout the plain per-submission context. BODY/html focus reset does not replace intent; final recovery requires that same still-current context, a connected original form, and currently cleared focus. Connected outside intent takes precedence. Disconnected outside intent takes **no** old-Save fallback; `onDestroy` clears pending context. No `$effect`, rendered-state dependency, parallel data access, or new copy was introduced.

Reviewed focused tests explicitly exercise real focusable BODY semantics in their update double, during-refresh timing, last intent, disconnected outside target, post-reset external focus, failure/error, and unmount. The source-owner's **28-pass / five-failure baseline comparison**, six-locale component AX and global/scoped checks remain **source-owner evidence**, not newly run test results here. This task deliberately ran no component/full suite, lint, typecheck or build.

**Disconnected external target while the original form remains mounted:** **component-only coverage, not newly certified on actual app**. No safe natural UI operation was used to disconnect just the last outside control without introducing another focus event/navigation; did not remove app DOM to manufacture a pass. Actual navigation/unmount is separately sampled above. Likewise actual server validation-400 and failed canonical-refresh branches were not newly induced; component/source coverage remains distinct. Local transport abort is not an actual backend/storage 500.

Selected-file evidence proves same connected input, filename `round5-failure-only.png`, and retained selection after failure. Reload discards that unsent selection before real retry. Successful-cover-remount fallback/old-file consumption guard remain source/component/earlier-runtime evidence, not a new durable cover-write acceptance. Generic Enter from a title input/editor remains the round-4 qualification; these tests explicitly focus Save and press Enter.

SHA comparison confirms retired embeds server route and moderation detail page are **unchanged from round 4**. Therefore did not redo their native four-POST 410 / localized Other-Iný acceptance, nor claim new forbidden-actor/native-no-JS coverage. Current source hashes and reviewed HEAD-relative diff are retained; HEAD-relative settings diff includes earlier work, not this task's authorship.

## Logs / historical SSR errors remain unresolved

Final bounded CLI capture: **2026-10-18T15:03:38.144Z–15:05:55.911Z**, limit 10000 per source:

- **67 server events; zero status >=500**.
- **442 runtime log records**, including 420 warn/error-level records/lines (not 420 independent defects).
- **Zero matching client warn/error ingestion records**; runtime page listener also saw zero page errors and zero HTTP >=500 responses.
- Runtime warning streams include `ownership_invalid_binding` and `derived_inert`; not silently counted as a clean runtime. Fourteen HMR-update records in this capture all name `/src/routes/layout.css`; full raw structured runtime/HMR output is retained, not just this summary.

No next naturally occurring SSR 500 appeared. Consequently there is no new request ID/path/full-stack failure artifact to produce, and **the three historical `null.function` causes remain UNRESOLVED**. `server-500-full-structured.json` is honestly empty. No induced SSR failure, error-polling/retry, "flake" label, or successful-request root-cause inference. Full CLI-provided structured events were retained without an additional lossy sanitization/summary pass; no credential headers or raw request bodies were captured.

## Evidence / restoration / ownership release

Evidence root: **`.dev/verification-2026-10-18-round5/`**.

- `runtime.cjs`, `results.json`, `runtime-output.log`: exact runtime method, 14 case results, actual response metadata, AX nodes and full focus traces.
- `{en,sk}-{outside,latest,during-invalidate,ordinary,failure-outside-file,failure-ordinary,unmounted}-pending.png`; mounted-case completed screenshots.
- `final-server.jsonl`, `final-runtime.jsonl`, `final-client.jsonl`, `server-500-full-structured.json`, `settings-request-ids.json`, `log-summary.json`, `capture.cjs`.
- `source-hashes.json`, `reviewed-app.diff`, `final-auth-status.txt`, `browser-closed.txt`.

Original/final fixture values verified by legitimate UI reload in both locales:

- Title: `UI runtime round3 2026-10-18`.
- Description: `Round3 final no-JavaScript verified native POST`.

No title, cover, authored content, switches or other settings were intentionally changed. Description whitespace was canonicalized back to the same stored value. No selected file was forwarded to storage. Final locale **English**, original saved owner **themis_user_1** verified by live CLI status; no login/switch/revocation was performed. Final CLI close returned **Browser closed**. **Sole 5184 saved CLI/auth/browser ownership is RELEASED.**
