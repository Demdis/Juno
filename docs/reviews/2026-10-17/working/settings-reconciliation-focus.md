# Settings focus through Kit reconciliation — round 4 fix

## Owned diff / release

Changed only `settings/+page.svelte`, `settings/settings-repeat-save.svelte.spec.ts` under
`admin/conversations/[conversationSlug]`, and this report. **Source ownership released for runtime576.**
Read AGENTS, development/frontend guidance, translate skill/i18n, round-4 runtime report,
settings-accessible-pending and the exact `.dev/verification-2026-10-18-round4/outside-focus-trace.json`.
Inspected installed Kit 2.70.2 `applyAction`/`reset_focus` BODY semantics.

Actual incremental source/test patch: **`.dev/settings-reconciliation-focus.diff`**. The production
baseline was reconstructed from round-4 `reviewed-app.diff` and SHA-256 verified against its recorded
`045560417eac2589a7580b654338984bf1ae044a126c4d61339fe825a0c3e563` snapshot. HEAD-relative page diffs
include earlier work; the existing test file remains untracked, not newly authored wholesale here.

## Implementation

- Declarative `<svelte:document onfocusin={trackPendingFocus}>` tracks the **last outside HTMLElement**
  in a plain per-submission context throughout pending, including awaited `update` and final tick.
  BODY/documentElement events do not overwrite intent. No `$effect`, Kit monkeypatch or unmanaged listener.
- Finally restores only cleared root/null focus on the still-mounted original form. Connected outside
  intent takes precedence over original form focus; disconnected outside intent explicitly blocks old
  Save/uploader fallback. Another already-focused control is never overridden.
- Context is cleared on completion and `onDestroy`; declarative document subscription is automatically
  removed on unmount. Original within-form recovery and consumed-cover Save fallback remain available
  only without outside intent.
- Unchanged: FormData-before-lock sequencing, duplicate cancellation, inert/disabled locking, six-locale
  polite/atomic pending region, native no-JS form, canonical reconciliation, success-only upload
  consumption, local 500 preservation, failed-refresh feedback and manual retry. No server/repository,
  authorization, schema, catalog, generated shared file or new copy changes.

## Focused evidence

All original **20 cases and assertions retained**, plus **8 cases**: outside before reply, changed during
async update, last outside wins, validation failure and error preservation, disconnected outside intent,
other focus after reset, and success-update unmount. Existing ordinary-focus/upload fallback cases now
also execute faithful Kit success BODY reset.

The helper temporarily gives BODY tabIndex=-1, calls actual `focus({preventScroll:true, focusVisible:false})`,
restores its prior tabindex and asserts activeElement is BODY. It does not substitute blur/synthetic
focus or skip the reset when outside focus exists. Focus moves inside the awaited refresh prove that
callback-entry-only sampling is insufficient. Test-owned outside controls use `appendChild`.

| Check | Result |
| --- | --- |
| Final installed Vitest Chromium, private workspace | **28 passed / 0 failed**, 1 file, 3.28 s, 556 ms test bodies |
| Same 28 tests against SHA-verified original round-4 production source | **5 failed / 23 passed**: existing outside case, before reply, during update, last wins, disconnected intent |
| Six configured locale CDP AX cases | **6 passed**, en/cs/sk/pl/hu/uk; exposed localized StaticText and polite/atomic named region outside inert controls |
| Global installed Svelte check, complete private source copy | **0 errors / 4 baseline warnings** in 3 unrelated files |
| Scoped installed ESLint / Prettier | **PASS / PASS**, both owned files |
| Scoped diff whitespace | **PASS** |

Logs: `/tmp/juno-settings-reconciliation-focus-tests-final.log`,
`/tmp/juno-settings-reconciliation-focus-baseline.log`, `/tmp/juno-settings-reconciliation-focus-check.log`.
The first private-copy check lacked the existing root `worker-configuration.d.ts`, causing 23 isolation-only
type errors. Copying that existing declaration into the private workspace produced the final 0/4 result;
no shared declaration/config/source repair. Chromium startup still emits the previously documented two
SSR telemetry `wrapDynamicImport` diagnostics; these are not concealed as a clean app-runtime result.

## Safety / remaining acceptance

Direct installed Node 24.22.0/CLI only. Private temporary source/catalog/config copy, private Vite cache,
private browser, allowlisted child environment and private dummy `.dev.vars`/Hyperdrive URLs pointing to
unreachable `127.0.0.1:1/settings_accessible_unreachable`. No pnpm/bootstrap/install/download, shared
browser/auth/SQL/provider, build, full suite, E2E or commit. E2E117 readiness failure and full-unit stage92
infrastructure are **not** counted as test passes.

Translate audit of this incremental surface: no new production text or message IDs; no domains/locales
changed. Existing pending copy is exercised in all six configured locales. No authored content moved.

**Remaining:** runtime576 must independently retest actual enhanced backend success through installed
Kit in English/Slovak after this release. Component tests mock network/forms orchestration, not real
backend POSTs; no new real-Kit/no-JS/screen-reader-speech acceptance is claimed. Existing Enter/editor
qualification and unrelated historical SSR failures remain outside this bounded fix.
