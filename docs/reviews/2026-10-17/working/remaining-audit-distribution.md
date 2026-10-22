# Remaining-work audit — distribution (16–18, 20, 23)

## Scope and evidence version

Read-only source/evidence audit; this report is the only project write. No tests, package commands, source evaluation, browser, authentication, SQL, remote queries, deployments or agents executed. Shared dirty main/index/HEAD/runtime preserved. Read AGENTS, development, architecture, voting, administration, access-control, product decisions, identity/source planning, iframe specification, canonical tickets, acceptance reports/matrix, iframe-mount-reproduction and verified-release-execution including its **final rollout addendum**. Historical intermediate blockers are not current failures.

Root baseline: `15daacbb5e973af9bec81a4814aba90e7c93c474` plus dirty changes. Production comparator: clean release candidate `/var/folders/_7/px5lzgc975df7638q14ctdmw0000gn/T/juno-release-j87acj6_/candidate`, commit `b865449219fe04c546650c62bf36c90fb40041e2`, operationally verified staging/production **0.1.20**. Comparisons below are actual file-content comparisons and inspected semantic diffs, not an assumption that every dirty file is unshipped. Production artifact binding relies on the final release record, not a fresh remote observation.

**Bottom line:** mounting is fixed and shipped. The real unshipped implementation is the new per-conversation required-domain/source authoring model, replay hardening, and ambassador presentation/discovery polish. Core first-touch attribution and free-text channel generation already exist in production. Stored two-channel and report-return journeys still need evidence; their absence is not evidence of missing implementation.

## 16 — LOCALLY_VERIFIED_NEEDS_RELEASE

Requirement: required exact domains, bare-domain HTTPS normalization, separate apex/subdomain, iframe wording; canonical ticket16 acceptance is controlling over older broad iframe-policy planning.

Root implementation: `src/lib/embed/placement-origins.ts:4–31` (`normalizePlacementOrigins`); distribution `+page.server.ts:83–143` (`placementInput`, `requireEditable`), `+page.svelte` (`sourceChooser`, required domains/create form); `src/lib/server/repositories/conversation-embeds.ts:601–635` (`createPlacement`), `:685–714` (`updatePlacement`); `participant-conversation-embeds.ts:144–260` (`resolvePlacement` authorization mode and origin policy). Schema `conversation-embeds.schema.ts:133–136,188–200` adds conversation authorization mode and constraints; corresponding Root migration is `drizzle/organization/0022_tired_rocket_raccoon.sql`.

**Actual delta:** production still has optional narrowing/inherited organization-policy authoring. It lacks `placement-origins.ts`, conversation authorization mode, required-domain normalization and this distribution UI. Production release explicitly contains organization migrations only through0021, not0022. Do not deploy these source files alone against production schema.

Evidence: acceptance16 eight bounded configuration/server cases; later ticket23 real authorized-parent positive and genuine HTTPS8444 CSP denial supersede the matrix's stale “unmounted” blocker. Exact apex/subdomain configuration/header evidence remains acceptance16's distinct evidence; port denial is not falsely relabelled an exhaustive apex/subdomain browser test.

Tests exist: distribution `page.server.spec.ts`; `conversation-embeds.spec.ts` includes exact domains/reference checks and conversation-mode cases; `participant-conversation-embeds-mode.spec.ts`. Historical focused results exist; **no fresh run here**. Legacy fixture absence is not an automatic new required work package.

Minimum next task: review/package the bounded16/17 authoring+repository+schema/migration slice for release, after focused checks on an authorized disposable database and normal migration compatibility/backup gates. Needs release authorization and isolated DB permission; no production mutation is authorized by this audit.

## 17 — LOCALLY_VERIFIED_NEEDS_RELEASE

Requirement: searchable existing active source, no source-less new iframe, blank optional description, stable locator/provenance on description edits. Sources remain reusable organization-owned records, not domain-bound or conversation-owned.

Root: distribution `+page.svelte:24–51` (`sourceChooser`), `+page.server.ts:99–109` (active configured source validation); `conversation-embeds.ts:57–63` (`normalizeDescription`), `:243–269` (`validateReferences`), `:601–635,685–714` (create/update); participant resolver `participant-conversation-embeds.ts:195–220` resolves source with trusted organization and rejects disabled source.

**Actual delta:** production distribution uses ordinary optional source select/“without source”; repository requires a nonempty name rather than optional description. Root removes description uniqueness and adds required active source/new-mode constraints. These are unshipped16/17 changes, not a missing loader fix.

Evidence: acceptance17 eight actual bounded cases, including blank-description creation, edit/blank/restore, missing-source crafted failure and fixed-channel round trip. Selected-source resolution is proved; mounted stored attribution is not inferred from frame GET. Foreign/inactive rejection has source/tests, not actual fixture acceptance. `conversation-embeds.spec.ts:500–576` covers missing/disabled/foreign sources and provenance-preserving edits; DB-dependent, not newly executed. Required source checks are present at action and repository boundaries; no concrete missing tenant guard found in inspected paths.

Minimum next task shares16 release slice, not another implementation rewrite. For additional security evidence use existing focused reference tests only with explicit disposable DB authorization. Whether to remove iframe-only fixed channel is **PRODUCT_DECISION**, not an established defect; ordinary/ambassador channels must remain.

## 18 — IMPLEMENTED_NEEDS_VERIFICATION

Requirement: same publisher attribution across iframe/hosted flows, applicable first touch retained through report-return/vote, distinct channel attribution useful in reports/statistics.

Already in production and byte-identical to Root: `conversation-participation.ts:144–149` feeds hosted URL hints; `conversation-embed-runtime.ts:150–158` feeds server-resolved placement hints; `conversation-link-builder.svelte:20–21,36–39,72–95` generates optional free-text channels. `participant-conversation.ts:338–380` (`ensureConversationAttribution`) resolves tenant source, inserts once with conflict-do-nothing and reloads canonical association; `:148–162` loads stored attribution, `:429–465` snapshots statements, `:1402–1415` snapshots submissions. Policy is **first entry per participant per conversation, including nullable first entry**, not first meaningful source or last touch. Existing attribution test file is byte-identical to production.

**Actual unshipped delta:** `participant-conversation.ts:1297–1331,1512–1522` adds exact receipt replay before current-card eligibility and tightens conflict replay ownership (participant aliases, subject type/id, fingerprint). The production fallback checks only submission id/fingerprint and lacks the early exact receipt path. This is a concrete replay-hardening delta already implemented locally, not evidence that all provenance storage is missing. Extended `participant-conversation-provenance.spec.ts:347–438` tests sequential replay, stale read, wrong card/actor/tenant and merged alias; historical independent replay report records48 passes/9 files, not a fresh audit run.

Evidence remaining: acceptance18 proves generated links/navigation only; stored two fresh channel registrations, populated report→return→accepted vote and numerical source/report usefulness are not established. Ticket23 resolves its old mounting dependency, **not** these attribution/result checks.

Tests: `participant-conversation-attribution.spec.ts:156–239` already covers independent entry shapes, ignored sources, nullable first-touch retention, per-conversation separation and concurrent winner. These are DB-dependent and read configured database connection settings through test code; they are **not safe SQL-free pure unit tests**. No execution here. Reporting/source metrics exist in `ambassadors.ts:121–255`; existence is not numerical runtime proof.

Minimum next task: bounded stored first-touch verification, preferably existing attribution repository spec on an explicitly isolated owned database. Extend only the same existing spec if needed for two fresh participants sharing one source with distinct channels, then prove later/direct entry does not overwrite either. Requires isolated DB/fixture-write authorization; do not point it at Root's configured DB. Later report-return proof additionally needs populated normal report state and permission for an accepted vote; do not fabricate these dependencies or launch analysis automatically.

## 20 — IMPLEMENTED_NEEDS_VERIFICATION

Requirement: verify existing ambassador own-channel flow and two copied links, not invent channel CRUD.

Already production: fixed-source link builder above; `ambassadors.ts:890–925` (`getAssignedOverview`, Root line numbers) derives source from authenticated member's active assignment and trusted tenant, not browser-selected source. Core own-source metrics and assignment-scoped reads predate the focused release.

**Actual unshipped delta:** ambassador `+page.svelte:17–32,56–62,90–119` adds own-source caption, distribution/channel explanation, disabled-source withholding and explicitly overall report wording. `ambassadors.ts:843–887` adds assigned-only discovery; this is related overview polish, not new channel storage. Own-channel/load tests are Root-only; `ambassadors-overview.spec.ts` also has local discovery changes.

Evidence: acceptance20 eight actual bounded cases include known assigned actor, fixed own source, native clipboard two-channel links and denied generic/foreign/unassigned reads. Missing separate stored registrations remains a verification gap, not missing channel entities. The same actor cannot establish two new first touches. Source/assignment IDs and capabilities are deliberately omitted here.

Tests exist: `ambassador/own-channel-links.svelte.spec.ts`, `ambassador/own-source-load.spec.ts`, `ambassadors-overview.spec.ts`, shared builder specs. No fresh run here. Minimum next task: share18's stored two-channel proof, then independently release the small presentation/discovery delta with its owning overview scope and localization checks. Needs isolated evidence actors/data or explicit normal existing-actor permissions, not new channel CRUD permissions.

## 23 — DONE (mounting fix deployed; bounded acceptance)

`src/lib/embed/loader.ts:152–173` creates a real sibling DIV for SCRIPT anchors; `:177–200` resolves declarative locator/URL and reuses mount registry; `:204–213` shares modern Symbol API without overwriting frozen legacy global. `administration.ts:81` generates `/embed/v2.js`. Loader, administration and v1/v2 endpoints are **byte-identical Root versus deployed candidate**. No remaining unshipped loader implementation delta identified.

Evidence: iframe-mount-reproduction's verified postfix records two actual hydrated frames,11 buttons, distinct stable credentials, initialize/resume, resize and reload without duplicates; genuine unauthorized HTTPS8444 gives browser CSP block and zero initialization. EN/SK chrome smoke passed; locale module graph1647→9. Mixed cached BASE first also passed. Final release addendum verifies staging/production0.1.20, correct v2 response-body hash and healthy web/worker; candidate tests525 pass/75 default skips plus53 Python pass. These are distinct evidence scopes, not additive full-ticket totals.

Actual Ghost-site integration and authenticated deployed interactive smoke were not performed. Record those as verification details requiring an authorized actual site/designated normal account if requested, **not “missing iframe” or a new legacy/SDK work package**. External Ghost404 is not automatically an open product defect. Do not reopen23 without a concrete current defect. No immediate implementation task recommended.

## Recommended ONE first task

**Verify stored first-touch channel separation using the existing participant attribution repository test boundary, only after the parent obtains isolated DB permission.** First inspect the existing focused test's normal configuration to ensure no shared/local/production database can be selected; no new framework, harness, SDK, OAuth or browser capture is needed. Execute just that owned test scope, inspect persisted canonical assertions, record two distinct channels and immutable later/direct-entry behavior. If DB work remains prohibited, explicitly stop at source evidence: a pure URL-generation unit test cannot certify stored attribution. Then consider the16/17 release slice; do not bundle all tickets into one change.

No new source defect or implementation gap was established by this bounded audit beyond the explicitly described already-fixed-local/unshipped replay and authoring deltas. Canonical tickets/matrix were intentionally not edited.
