# Ghost public reference: read-only inspection

## Observed facts

- Unauthenticated HTTPS GET of `https://demdis.sk/juno-test/` returned **301**. Its redirect was privately validated as HTTPS, the same public article path, and an allowed canonical host variant, without credentials, query, or fragment.
- One canonical-article GET returned **404**. Inspection stopped. No authentication/paywall/challenge marker was detected by the bounded static checks; this is not a browser verification.
- No loader was fetched. No iframe, API, participant command, source-policy query, or extracted code was executed. No browser or local application runtime was used.
- Consequently, the published article's embed-marked script/container counts, loader version, classic/module/async/defer flags, duplicate IDs/scripts, Cloudflare rewriting/blocking flags, loader reachability/status/content type, and route-version match are **not established**. A 404 response is not evidence of the original article's markup or absence of an embed.

## Local context

Read only `src/lib/embed/administration.ts`, `src/lib/embed/loader.ts`, and ticket 23 lines 460–506. The current generated snippet is an asynchronous classic script using `/embed/v2.js` with organization/conversation/embed attributes. The current loader creates a sibling container for a script anchor; its source documents the legacy `/embed/v1.js` alias. No deployed-code equivalence or hash comparison was attempted.

Ticket 23 records a Ghost integration that did not expand as expected, but neither the recording nor this static inspection proves a root cause. The separately reported successful current-snippet HTTPS-parent test is context, not independently repeated here.

## Private artifacts and limits

Private capture directory: `/tmp/juno-ghost-inspection.Ce1soSAt` (verified mode 700; every contained file mode 600). It contains raw response captures, a private helper, redirected process output, redirect validation, and sanitized summaries. Raw artifacts must remain private. The canonical safe summary's generic “no redirects followed” label is stale: the explicit redirect field and this report correctly record the single validated canonical redirect.

No source edits, deployment, external-site modification, or matrix changes were made.

## Remaining questions

Is the reference article now removed/unpublished or available at a different authorized public URL? Its original/current snippet cannot be compared until a publicly reachable article or owner-provided sanitized markup is available. Browser mounting, resizing, cache effects, and any app bug remain unverified; no cache or defect attribution is warranted.
