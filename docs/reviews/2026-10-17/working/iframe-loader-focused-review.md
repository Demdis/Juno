# Focused iframe loader review

**Result: no blockers found in scope.** Independent source-only comparison against `15daacbb5e973af9bec81a4814aba90e7c93c474`; no tests, browser, runtime, framework evaluation, service changes, or external writes performed. Only this review artifact was written.

## Concrete defect and fix

- BASE `src/lib/embed/administration.ts:75–81` generated an async **script** with the locator in `data-juno-embed`. BASE loader treated that value as a URL, whose resolved pathname fails its documented embed-route matcher. Thus the ordinary generated snippet fails initialization before mounting—not a cosmetic issue. Even supplying a valid embed URL to the BASE script anchor would append the iframe inside a non-rendered script element.
- Current `src/lib/embed/loader.ts:152–160` creates a sibling DIV for script anchors; `183–188` recognizes the generated locator and derives the route from the loader origin and declared slugs. Ordinary DIV mounting remains unchanged.
- `loader.ts:164–173` makes destruction idempotent, removes the message listener, iframe and generated DIV, and deletes the original anchor's registry entry. Events still target the original integration anchor.
- `loader.ts:193–205` resolves URLs using the executing loader, then delegates to the first global API's mount registry. Repeated async executions may rescan, but the shared mount function returns the existing handle rather than duplicating frames/listeners. BASE already supplied the registry, initialization, resume and resize machinery; these are not newly implemented features.
- Exact message origin/window, protocol, locator, instance and payload validation at `loader.ts:131–149` is unchanged. No new security or lifecycle blocker identified in the reviewed delta.

## Cache and source coverage

`administration.ts:81` now emits `/embed/v2.js`. Both `src/routes/embed/v1.js/+server.ts:1–11` and `src/routes/embed/v2.js/+server.ts:1–13` serve `EMBED_LOADER_SOURCE` with `public, max-age=31536000, immutable`; protocol and continuity namespace remain v1. The distinct URL avoids a fresh cached v1 body for newly copied snippets. Existing v1 integrations may need recopying or their asset URL updated; a server body/header change cannot invalidate an already-fresh browser cache. No production/Ghost asset version or cache purge was inferred or attempted.

Read, **not executed**: `src/lib/embed/loader.test.ts` covers generated script-anchor/locator mounting, loading/ready states and repeated loader execution, plus ordinary destroy/remount, multiple-frame identity and spoofed messages. Its fake DIV removal is a no-op, so it does not prove actual generated-wrapper detachment. `src/lib/embed/administration.spec.ts` checks exact generated markup; both versioned endpoint tests check response bodies/headers, and v2 tests check distinct cache keys and v1 protocol/storage compatibility. These are source assertions, not runtime results.

## Minimal release cluster and limits

Production fix: `src/lib/embed/loader.ts`, `src/lib/embed/administration.ts`, and `src/routes/embed/v2.js/+server.ts`; retain the existing v1 endpoint. Companion regression files: `src/lib/embed/loader.test.ts`, `src/lib/embed/administration.spec.ts`, `src/routes/embed/v1.js/server.test.ts`, `src/routes/embed/v2.js/server.test.ts`. Cache-migration guidance: `docs/conversation-iframe-voting.md`. No schema, authorization-policy, framework, or broader UI changes are required by this reviewed delta; dependencies beyond this scope were not verified.

The coordinator supplied successful controlled-HTTPS generated-snippet evidence; this review did not independently repeat it. Two-frame and negative-origin runtime retests remain with runtime owner 619. This is not a whole-PR or deployed-site approval.
