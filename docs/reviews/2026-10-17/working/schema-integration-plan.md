# Coordinator-owned schema integration plan

## Observed migration reality

Current checkout has incremental organization migrations `0000` through `0021` plus corresponding
Drizzle snapshots/journal. This supersedes the stale development-doc statement about one replaceable
baseline. Do not delete/regenerate history or reset the populated local databases. Generate an
**additive** migration only after schema owners finish and inspect its SQL before applying locally.
No agent has permission to apply migrations yet.

## Assigned schema ownership

- `analysis-workspace`: analysis.schema.ts exploratory-run active partial-index block only; preserve
  cross-actor isolation by including trusted requestedByUserId in the existing resource limit.
- `saved-report-core`: conversation-reports.schema.ts nullable name and default-empty outputCardIds
  presentation eligibility, separate from clustering configuration/hash; preserve legacy internalNote.
- `iframe-configuration`: conversation-embeds.schema.ts relaxed optional description (internal name
  may be empty/nonunique), explicit legacy(default)/conversation authorizationMode. Preserve records,
  locators, existing source bindings and legacy inherited restrictions.
- `frozen-card-output`: NEW analysis-card-output.schema.ts and sole schema.ts export edit for a
  result-scoped privacy-safe categorical aggregate table; no private membership projection needed.

No overlap beyond imports should be necessary. Existing shared event-schema changes require separate
coordinator authorization; do not stuff new unrecognized fields into strict typed event payloads.

## Compatibility decisions approved by coordinator

1. Report names nullable: no destructive note-to-name migration, no accidental public disclosure of
   internal notes, no mandatory blank-name policy. Legacy unnamed entries use neutral display fallback.
2. Output cards default empty even for old reports; newly added cards cannot appear implicitly.
3. New conversation-mode iframes require explicit active source and exact nonempty domains, no legacy
   trusted-host identity or org-enable prerequisite. Legacy rows retain old runtime behavior exactly;
   ordinary edits cannot silently promote legacy records or relax inherited restrictions.
4. Iframe description is not identity: keep locators stable; remove the old name uniqueness requirement,
   allow multiple empty trimmed descriptions, retain max length without random fallback names.
5. Card aggregate projection freezes actual selected snapshot cohort, including selected but unclustered
   participants; never substitute clustered-only projections, live answers or whole-conversation data.
   Old results lacking projection show unavailable rather than fabricated backfill. Current no-filter
   voter-seed semantics stay unchanged pending the explicit nonvoter-eligibility product decision.

## Verification before and after local application

- Inspect git status to ensure no concurrent/unrelated migration author changed the same history.
- Generate new organization SQL/snapshot/journal with normal pinned Drizzle tooling, without touching
  control schema/history unless the invitation implementation proves a concrete need.
- Review SQL for drops/rewrites: expected constraint/index replacement is not permission to drop data.
- Check legacy rows satisfy added default branches. Test fresh migration chain on an isolated local
  database where feasible; preserve populated shared data and do not target staging/production.
- Apply reviewed additive migration to intended local databases only once, through documented tooling.
- Verify counts/legacy locators, schema guards, concurrent-run isolation, standalone versus legacy
  iframe authorization, named reports/default-off output and result aggregate FK/retention behavior.
- Re-run application checks, focused schema/repository tests, worker tests and runtime integration.
