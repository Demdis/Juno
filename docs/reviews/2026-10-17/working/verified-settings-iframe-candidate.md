# Verified settings and iframe — assembled staging candidate

## Targeted mixed-version correction addendum

The independent review's P2 legacy-global collision has a narrow source correction in both Root and
this candidate: `src/lib/embed/loader.ts` now routes declarative mounts through its versioned shared
modern API, not an unknown `window.JunoEmbed`; the existing frozen legacy global remains untouched.
`src/lib/embed/loader.test.ts` adds focused frozen-legacy-first and modern-first alias/re-entry coverage.
The prior assembly narrative below describes the original pre-correction snapshot; this addendum
supersedes its unversioned-global registry description only. No manifest membership or approval count
has changed. The external `manifest.json` now records these current SHA-256 values:

- `src/lib/embed/loader.ts`: `d5864236077a8172943ec64c0da782cf6c457f49a6097ef313d05390ad7c491c`
- `src/lib/embed/loader.test.ts`: `8bb4d001b9b085799be3bd23abfeb1e8611683672e9dcaa9cf10b313eb3956a1`

Both files are byte-equivalent across Root and candidate. All other candidate-manifest file hashes
remain unchanged. Dependency-free Node VM/DOM mocks passed 12 cases across the two trees, plus two
preimage regression-sensitivity checks; these are not Vitest results or real-browser evidence. The
legacy API is a frozen stand-in, not execution of the full cached BASE asset. Actual mixed-v1 browser
verification, framework checks and independent approval remain pending. No new release approval is
claimed. Exact patch/preimage evidence and limits:
`/Users/beowulf/code/demdis/juno/docs/reviews/2026-10-17/working/iframe-mixed-version-fix.md`.
All source leases are released; the existing Root service was not operated on.

## Status and ownership

**Assembled; static audit passed. Not tested, committed, built, published, or deploy-ready.** Staging only. The coordinator retains final commit/release authorization after fresh checks; production is excluded.

- BASE and unchanged Root main HEAD: `15daacbb5e973af9bec81a4814aba90e7c93c474`.
- Release branch: `release/verified-settings-iframe-j87acj6_`.
- Candidate: `/var/folders/_7/px5lzgc975df7638q14ctdmw0000gn/T/juno-release-j87acj6_/candidate`.
- Private captures, allowlisted summaries, and SHA-256 file manifest: candidate's parent directory (`assembly-summary.json`, `static-summary.json`, `manifest.json`). Do not print raw captures.
- Dedicated parent and candidate directories are owner-only; all candidate files/directories have no group/other permission bits from creation. No dependencies were installed, linked, or copied. This is a normal release worktree, not an E2E harness.
- Candidate index remains unstaged. **16 changed/new files: 13 tracked modifications, 3 new files.** Existing v1 endpoint/test remain unchanged and included through BASE.
- Source assembly complete: release all candidate-file ownership to the next verification agent. No source/runtime leases retained. Root source, index and HEAD were not modified by this task; this report is the only authored Root file. Root CLI/service/browser/auth/bindings/database were not accessed. Supplied Root5184/PID62915 health and browser-closed state were not independently rechecked.

## Exact proposed release manifest

Settings (8):

1. `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/+page.svelte`
2. `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/settings/settings-repeat-save.svelte.spec.ts`
3. `messages/conversation/admin-settings/en.json`
4. `messages/conversation/admin-settings/cs.json`
5. `messages/conversation/admin-settings/sk.json`
6. `messages/conversation/admin-settings/pl.json`
7. `messages/conversation/admin-settings/hu.json`
8. `messages/conversation/admin-settings/uk.json`

Iframe production/test delta (6):

9. `src/lib/embed/loader.ts`
10. `src/lib/embed/loader.test.ts`
11. `src/lib/embed/administration.ts`
12. `src/lib/embed/administration.spec.ts`
13. `src/routes/embed/v2.js/+server.ts`
14. `src/routes/embed/v2.js/server.test.ts`

Dev mitigation (2):

15. `vite.config.ts`
16. `docs/development.md`

The new files are the settings regression test and the two v2 endpoint files. The generator and its existing test change only `/embed/v1.js` to `/embed/v2.js`. Loader changes relative to BASE are limited to the documented asset comment, script locator interpretation, real sibling DIV mounting/removal, and declarative re-entry through the existing global API registry. Existing idempotent destruction/registry deletion are retained. Loader test changes concern these mounts, re-entry, asset revisions, destroy/remount, and existing protocol/spoof validation; no new schema/source/domain fixtures or runner are imported.

Vite differs from BASE only at the three authorized edit sites: command callback opening, official Paraglide outputStructure option, callback closing. Development docs add only the Paraglide paragraph, not the unrelated local moderation/provider paragraph.

**Omitted:** `scripts/verify-isolated-e2e.ts` does not exist in BASE. No unrelated isolated runner was imported. A static scan of all BASE tracked source/script TS/JS/MJS/Svelte files found no direct `vite.config` consumer or `mergeConfig` usage. Vite's existing nested project `extends` entries remain untouched. Normal Vite loading/callback compatibility still needs fresh build/check verification.

No migrations (including 0022), schema, dependencies, lockfiles, repositories, authorization-policy changes, Python worker, report/provenance/source-21 expansion, generated Paraglide output, private harness, pins, observers, credentials, recordings, dumps, review bundles, or `.dev` state were copied.

## Static dependency and compatibility audit

- Exact manifest membership and SHA-256 hashes checked after assembly; all unchanged during audit. `git diff --check` passed; independent trailing-whitespace inspection also covered the three untracked files. These are static checks, not unit tests or a typecheck.
- Forty distinct direct imports in changed TS/Svelte source were inspected by a filesystem/package-manifest resolver: zero unresolved direct imports. Generated `$types` and Paraglide modules, and framework virtual modules, were explicitly deferred to normal generation/checks. No dependency/framework/configuration code was evaluated.
- BASE already declares SvelteKit, svelte-sonner, Paraglide, Vitest/browser stack and existing component imports. BASE root layout mounts Toaster; BASE uploader has the cover-image data-slot consumed by focus recovery.
- Settings server action is byte-identical to BASE and Root. It authorizes through the request-bound organization repository, trims and saves canonical settings, returns `{ success: true }`; the existing repository mutation requires conversation update permission. No parallel route data access was introduced.
- The fixed loader is standalone. BASE already contains the matching embed page, `frame-runtime.ts`, `messages.ts`, remote functions, runtime, participant embed repository, and embed migration 0018. No reference from this fix to 0022 or a new repository is required.
- BASE frame parsing accepts exactly `parentOrigin` and `frameInstanceId` fragment keys, checks exact HTTP(S) origin and UUID, and validates initialize origin/window/protocol/locator/instance. The fixed loader retains that fragment format, v1 protocol, v1 resume storage namespace, exact source/origin checks, and the same optional initialize fields. BASE remote/runtime accepts the same optional locale, resumeCredential and externalSubject; issued credential/ISO expiry and 100–10000 resize contract match. Credentials stay in postMessage/storage, not URLs. This is source compatibility, not a new BASE runtime result or deployed-schema check.
- Existing v1 route/test are unchanged. New copied snippets select a distinct immutable v2 asset URL; an already-fresh browser-cached v1 response cannot be retroactively invalidated. Existing integrations may need recopying/update; no cache purge or Ghost fix is claimed.

## Translation skill — candidate-only audit

Read AGENTS, development/i18n guidance and the translate skill. Audit scope was this exact candidate diff, not Root's other message/UI changes.

- BASE `project.inlang/settings.json` confirms English base plus `en`, `cs`, `sk`, `pl`, `hu`, `uk`, and already registers `conversation/admin-settings`.
- Each of six candidate domain files has the same 42 message keys (excluding `$schema`); exactly four additions per locale: `conversation_admin_settings_save_error`, `conversation_admin_settings_refresh_uncertain`, `conversation_admin_settings_update_error`, `conversation_admin_settings_saving`.
- Existing values in **every locale** are preserved. The four unrelated Slovak statement→opinion editorial changes were deliberately omitted; no approval for those terminology edits was inferred.
- All four new messages are nonempty in all six locales; full-domain key and placeholder parity passed. New keys have no interpolation variables. Each new key occurs exactly once among each locale's registered message domains.
- Reviewed English and translated failure/uncertain-refresh/update-error/saving wording, page feedback, toast, live-region/accessibility copy, and existing server-returned presentation messages. New platform copy uses Paraglide; existing success toast/message was reused. No new hardcoded user-facing copy was found in the selected delta.
- Loader developer errors, protocol identifiers, fixtures, and documentation remain intentional non-UI exceptions; product name Juno is unchanged. No organization-authored content or generated files were translated/edited. This is not native-speaker certification.
- **Deferred, not passed:** translation compilation, generated-message typing, focused format/lint, Svelte/TypeScript checks, unit/browser tests and fresh non-English runtime check on this candidate. The skill's executable verification cannot be claimed complete under the static-only restriction.

## Evidence boundaries and remaining gates

Coordinator-supplied prior bounded evidence: two unmodified async snippets on a real HTTPS parent mounted and initialized distinct credentials, resized at two widths, resumed on reload without duplicates; denied HTTPS8444 was blocked by CSP with zero initialization; dev Paraglide requests fell 1647→9 without observed application errors; ordinary EN/SK chrome verified. These results belong to the prior Root runtime, not a fresh run of this extracted BASE candidate.

Ghost reference404 remains unverified. No votes, report-return flow, production build/runtime, source21 implementation or broad feature acceptance is inferred.

Next verification owner must obtain the appropriate execution/dependency/runtime window and run the existing localization compiler, checks, focused settings/loader/generator/v1+v2 endpoint tests, formatting/lint, complete appropriate suite, and Node production build against this exact candidate. Browser interaction must use the separately authorized existing workflow; no private isolated E2E/source/harness permission is implied. Full default publisher checks must remain enabled. Confirm actual staging schema compatibility, deployment configuration/security and recovery separately without importing excluded migrations opportunistically. Coordinator authorizes the final commit only after fresh checks; then the release owner can use the established immutable-version staging release path and deployed checklist. No tag, remote, publish, provider or deployment operation occurred here.
