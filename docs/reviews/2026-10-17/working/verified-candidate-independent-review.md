# Independent direct review — verified settings and iframe candidate

## Scope and result

Reviewed the candidate at `/var/folders/_7/px5lzgc975df7638q14ctdmw0000gn/T/juno-release-j87acj6_/candidate` against BASE `15daacbb5e973af9bec81a4814aba90e7c93c474`, using the supplied direct-review rubric. **One actionable P2 finding; no P0/P1 finding identified. This is a static review, not runtime approval or release authorization.**

Read the complete tracked diff (including its continuation) and the full contents of all three new files. Coverage is **16/16 candidate files**, with no candidate-file coverage gaps:

- Settings page and new `settings-repeat-save.svelte.spec.ts`.
- All six `messages/conversation/admin-settings/{en,cs,sk,pl,hu,uk}.json` deltas.
- `src/lib/embed/{loader.ts,loader.test.ts,administration.ts,administration.spec.ts}`.
- New `src/routes/embed/v2.js/{+server.ts,server.test.ts}`.
- `vite.config.ts` and `docs/development.md`.

Read candidate AGENTS and relevant development, frontend, access-control, conversation-administration, iframe, and i18n guidance, plus the translate skill. Followed the settings action, uploader/editor interfaces, existing Toaster registration, frame fragment/message receiver, embed remote/runtime DTOs, package declarations, legacy endpoint, and BASE loader source. All Git/source operations targeted the candidate; the supplied Root manifest was read separately. The only authored project artifact is this requested report.

## Finding

### P2 — Do not delegate v2 mounts to an already-loaded cached v1 implementation

**Location:** `src/lib/embed/loader.ts:198–199` (with the unchanged global installation guard at line 205).

**Scenario:** A publisher page retains an older `/embed/v1.js` integration and adds a newly copied `/embed/v2.js` snippet. The browser has the old immutable v1 response cached, and that script executes first. BASE v1 installs `window.JunoEmbed` as non-writable/non-configurable. The v2 loader consequently does not install its own API, and its new declarative path delegates to `window.JunoEmbed.mount(container, options)`—the cached BASE implementation.

**Impact:** Although v2 resolves the locator into a valid absolute URL, BASE `mount` still calls `container.appendChild(iframe)`. For the generated SCRIPT anchor this puts the iframe inside non-rendered script content, bypassing v2's sibling-DIV fix. Thus fetching the distinct v2 asset does not repair the newly copied snippet on mixed-revision pages; async execution order determines whether it renders. BASE's failure to render its own old snippets is preexisting; the candidate-specific defect is routing the new v2 integration through that obsolete mount implementation.

**Requested correction:** Share mount state among compatible fixed loaders without selecting a legacy mount solely because the unversioned global exists. Use a revision/capability-aware internal registry/API that can coexist with the immutable legacy global. Add a regression that executes the actual BASE loader followed by v2 in one document and confirms that the new v2 SCRIPT gets one visible sibling iframe. Existing `assetRevision` tests execute the new source under two URLs; they do not cover an old cached implementation.

**Evidence level:** Deterministic source trace, not an executed reproduction. BASE source explicitly appends to the supplied container and makes the global non-replaceable; candidate line 199 explicitly selects that global.

## Other rubric outcomes

### Settings and localization

- The enhanced submit captures FormData before locking controls. A synchronous `saving` guard cancels duplicate submissions; fieldset disabled/inert state prevents ordinary new edits during reconciliation.
- `update({ reset: false })` retains edits on validation failure. Error results remain local instead of replacing the page, and uncertain refresh receives separate messaging without automatic resubmission or upload consumption.
- On a successful canonical reload, reconciliation covers title, description, languages, access, four participation switches, localized Markdown, voting-button configuration, and editor/preview language selection. Only the uploader is remounted to consume successful file/delete intent.
- Focus recovery waits for pending rendering, preserves deliberate outside intent through BODY resets, and checks connection/current intent before restoring. The Saving live region is outside the inert subtree; success uses the existing toast/Toaster and no competing JS inline success announcement.
- The four new platform-message keys occur in all six locale deltas with matching non-interpolated shape. No organization-authored content was moved into Paraglide. This is not native-speaker translation certification.
- Existing server action, repository boundary and DTO shape are preserved; no new server authorization or data-access path was introduced. No additional introduced settings defect was identified by source inspection.

### Loader and compatibility

- For a fixed-loader-only page, generated SCRIPT locators resolve to the documented route and use a real sibling DIV; existing DIV URL/locator conventions remain supported. Repeated fixed-loader executions delegate to the first fixed registry, whose idempotent handle and destroy behavior retain listener/iframe/registry cleanup.
- Exact target origin, event origin/source, protocol, placement locator and frame-instance guards remain intact. Resize bounds, credential transport/storage namespace and fragment keys match the existing v1 receiver and remote/runtime interfaces. Credentials are not added to URLs.
- The generator selects `/embed/v2.js`; both asset endpoints return the shared source with immutable JavaScript/security headers. The new URL bypasses a fresh v1 HTTP cache entry, but does not by itself solve the in-document legacy-global collision above.
- Old cached v1-only failures are preexisting and are not counted as a separate finding.

### Vite and dependencies

- The callback uses the standard `command` input and preserves the existing plugin/options/project structure. Nested Vitest projects still extend the same config path. No direct config-object/`mergeConfig` consumer was found in candidate application or script source.
- Serve selects `locale-modules`; build explicitly selects the former `message-modules` default. Locale strategy, output directory, message imports, and server middleware API remain unchanged. No second runtime/output directory was introduced.
- New source imports use existing declared SvelteKit/Svelte, Sonner and Vitest/browser dependencies or existing local modules. No missing dependency hunk or concrete build mismatch was identified statically. Framework-generated route/message types and actual callback/plugin execution remain unverified.

## Limits and safety

No checks, tests, builds, installs, SDK/config evaluation, browser/service interactions, network/provider/SQL operations, staging, commits or deployment were performed. No private environment/auth/development artifacts were read. Git output was captured owner-only before reading the relevant source/status/diff captures; no identity/history/remote output was requested.

Supplied prior Root test/browser observations are not execution evidence for this extracted candidate and were not represented as such. Ghost 404, voting and report-return remain untested, not newly inferred code findings. Fresh exact-candidate verification remains a release gate once separately authorized. No ownership leases are retained.

## Follow-up — mixed-version P2 resolved in source

Narrow independent re-review of the updated candidate `src/lib/embed/loader.ts` and `src/lib/embed/loader.test.ts` only; the historical 16-file review above is preserved. **The reported P2 is resolved at the source level. No new actionable blocker was identified in these two-file changes.** This supersedes the finding's open status, not the execution limits or release gates.

- `mountDeclarative` now calls lexical `api.mount`, not the potentially legacy public global. The revision-specific `Symbol.for('juno.embed.loader.v2')` key (with string fallback) is resolved/installed before either immediate scanning or DOMContentLoaded listener registration. Thus every scan sees an initialized modern API.
- A cached legacy `window.JunoEmbed` cannot capture modern declarative mounts. Its existing frozen, non-replaceable public global remains untouched; when absent, the public alias is still installed with the modern API.
- Repeated modern executions retrieve the same modern API and therefore the owning mount closure's WeakMap, credentials and handles. Later scans may perform redundant URL resolution, but shared `mount` returns the existing handle rather than appending another iframe/listener. Destroy still removes the iframe/generated DIV, listener and owning registry entry; later scanning can remount.
- The changes do not weaken message origin/source/instance validation, introduce credential exposure, change the protocol, or alter the existing mount/destroy security boundary. No introduced lifecycle defect was identified by source inspection.
- The new tests inspect legacy-first global isolation, visible sibling mounting and modern-execution deduplication, plus modern-first public alias identity and destroy/remount. The legacy-first test installs a frozen legacy API double; it does not execute the old loader's own scanner. The author's reported VM/preimage passes were not rerun or treated as native/Vitest/browser evidence by this reviewer.

**Mixed-signal caveat:** Cached legacy code can still run its own old declarative scanner, misinterpret the new script's locator as a URL, and emit its own `initialization-invalid` event. That behavior belongs to the already-cached preexisting code; it is distinct from the now-resolved modern mount delegation defect. This review does not claim all mixed-version signals are clean or that old integrations are repaired.

No checks, tests, runtime/browser interactions, dependencies, framework/SDK evaluation, SQL, CI, commit/stage or deployment operations were performed for this follow-up. Actual mixed-version browser behavior and exact-candidate framework/build execution remain unproved here and await separately authorized verification. No ownership leases are retained.
