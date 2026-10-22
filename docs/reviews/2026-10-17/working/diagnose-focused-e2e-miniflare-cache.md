# Focused read-only Miniflare cache investigation

Status: research complete; no proposed runtime change applied or tested.

## Preserved historical observations

The supplied candidate uses Wrangler 4.123.0. Controller 7 reportedly started its worker; readiness returned HTTP 500 attributed to an authentication-secret issue. Another investigator owns that binding/readiness issue; this investigation did not repeat it.

The new `node_modules/.mf/cf.json` remains an **unapproved historical filesystem difference**. Reported existing regular-file content changes: 0. Identifying the producer does not retroactively approve, delete, or erase the difference. Historical privacy, process, dependency, HTTP, and root-drift findings remain open.

## Resolution evidence, not an assumed package layout

Used the existing pinned Node 24.22.0 executable for public `createRequire` / `require.resolve` metadata resolution only. No Miniflare or Wrangler SDK implementation was imported or executed.

- The normal candidate `node_modules/.bin/wrangler` is a regular shim, not a symlink. Its realpath was resolved privately; its contents reference the public `bin/wrangler.js` entry.
- Resolved Wrangler's actual `package.json` in candidate context. Its version is 4.123.0, its public `wrangler` bin is `./bin/wrangler.js`, and that bin references `wrangler-dist/cli.js`.
- From that actual CLI package context, public module resolution successfully located Miniflare's entry and package metadata. Wrangler declares and resolves Miniflare **5.20260811.1-alpha**, with main `./dist/src/index.js`.
- Inspected targeted literals and implementation structure in those resolved files, without assuming a flat pnpm store, a maximum traversal depth, or absence based on an unsuccessful directory search. Actual external installation paths remain private.

CLI stdout/stderr were captured privately outside the repository with restrictive creation permissions. Cache inspection was limited to regular-file stat information and schema key names; no cache values or content hash were emitted. The cache is a regular file with mode 0600 and schema keys consistent with `Request.cf`, including network, TLS, and location-related field names. That classification is not a privacy clearance. Earlier broad identifier extraction was not sufficient as a privacy filter because literals can tokenize as identifiers; privacy findings remain open and no sensitive-looking output is reproduced here.

## Exact producer and stage

Installed Miniflare's `dist/src/index.js` contains:

- `getDefaultCfPath` near line 81428;
- environment handling and `setupCf` near lines 81516–81530;
- a call to `setupCf(this.#log, sharedOpts.cf)` near line 112039, inside configuration assembly (`#assembleConfig`).

Thus this cache is produced during Miniflare configuration/startup or reconfiguration, before serving an application readiness request; it is not an application-authentication cache, dependency installation output, or the Workers Cache API persistence store.

The default path algorithm, confirmed in the installed implementation, is:

1. If `MINIFLARE_CACHE_DIR` is nonempty, resolve `cf.json` below it.
2. Otherwise use existing `node_modules/.mf/cf.json`.
3. Otherwise use existing `.wrangler/cache/cf.json`.
4. Otherwise, if `node_modules` exists, choose `node_modules/.mf/cf.json`.
5. Otherwise choose `.wrangler/cache/cf.json`.

These defaults use process-working-directory-relative path resolution. An explicit CF cache pathname overrides the default calculation. The inspected cache path is consistent with this algorithm; the original controller's effective environment and working-directory transitions were not reconstructed.

## Network classification

With ordinary defaults, `setupCf` first reads and parses the cache and checks its modification age against 30 days. A missing, unreadable, invalid, or stale cache leads to an external fetch of Cloudflare's public metadata endpoint, `https://workers.cloudflare.com/cf.json`, with a 3000 ms abort timeout. After parsing the response, Miniflare recursively creates the parent directory and writes the downloaded response text as the cache. A failed fetch or write falls back to built-in placeholder metadata.

Consequently this is **potential external Cloudflare metadata egress plus filesystem persistence**, not safely classifiable as local-only or benign merely because the worker is local. The implementation writes this file on the successful fetch/parse/write path. A newly appearing file is consistent with that path, but no original-run network trace or writer-level attribution was collected: it does not independently prove the precise request, redirect chain, response, originating public address, or sole writer. No endpoint was contacted by this investigation except public documentation/source retrieval.

## Supported public controls

Cloudflare explicitly documents these controls for `wrangler dev`; no private SDK import, loader, undocumented flag, config copy, dependency edit, or installation is required:

| Control | Effect and qualification |
| --- | --- |
| `CLOUDFLARE_CF_FETCH_ENABLED=false` in the child process environment | Preferred minimal isolation: returns built-in fallback metadata before cache reads, fetch, directory creation, or cache write. Use the literal `false`: current docs also mention `0`, but this installed implementation specifically compares the lowercased value to `false`. |
| `CLOUDFLARE_CF_FETCH_PATH` with an absolute file path inside controller-owned private temporary storage | Relocates this particular cache. **Does not disable networking**: missing, invalid, or older-than-30-day content can still trigger fetch and replacement. |
| `MINIFLARE_CACHE_DIR` with an absolute controller-owned private directory | Supported default-directory override; `cf.json` is appended. Also does not disable fetch. |
| Public Miniflare constructor `cf: false` | Disables CF fetch and uses fallback metadata. This is a Miniflare API option, not a demonstrated Wrangler CLI/config option. |
| Public Miniflare constructor `cf` object | Supplies deterministic metadata directly, avoiding the cache/fetch path. Research only; adopting another API boundary is unnecessary here. |
| Public Miniflare constructor `cf` filepath, or documented environment cache filepath | A fresh valid deterministic fixture can be read, but file age/read/parse failure can cause network refresh; this is not an unconditional offline mock guarantee. No fixture was created. |

Explicit Miniflare `cf` takes precedence over environment controls. Otherwise disabling takes precedence over a custom CF pathname. No corresponding `cf` input was found in the installed Wrangler config schema, `GetPlatformProxyOptions`, or `Unstable_DevOptions`. The `PlatformProxy.cf` declaration is returned state, not a constructor input. Therefore do not claim Wrangler's public API exposes Miniflare's `cf` option directly or invent `--cf` / TOML settings. The documented process environment is the supported Wrangler-facing control.

`WRANGLER_CACHE_DIR` is a different cache boundary, not a substitute for these CF-specific controls. Cache API `cachePersist`, general persistence directories, and metrics/error-report switches likewise do not establish that this fetch is disabled.

## Minimal owning boundary and remaining evidence limits

A future authorized change should be confined to the owned controller's Wrangler child-process environment: explicitly disable CF fetch with the documented setting. If fetched CF metadata is genuinely required instead, pass the CF-specific absolute private temporary cache path and explicitly authorize metadata egress. Do not modify root environment files, application bindings/authentication, source, dependencies, caches, or existing runtime processes. No private-working-directory workaround is necessary; proving all Wrangler config/entrypoint path rebasing would be additional work and would still not itself disable egress.

The fallback path provides stable built-in placeholders for this metadata boundary, not a promise of complete determinism or zero network activity elsewhere in Wrangler or the application. Runtime verification of the prospective controller change remains outstanding. Worker readiness, HTTP success, other filesystem drift, provider isolation, and broader privacy/process issues are not resolved by this report.

No new server, build, browser, health check, SQL operation, provider operation, agent, commit, deployment, cache deletion, source edit, dependency edit, or resource-bearing SDK execution was performed. Only this report was written in the root repository.

## Public references

- [Cloudflare Miniflare: Request.cf and environment controls](https://developers.cloudflare.com/workers/testing/miniflare/get-started/#requestcf-object)
- [Wrangler supported system environment variables](https://developers.cloudflare.com/workers/wrangler/system-environment-variables/)
- [Public upstream Miniflare CF implementation](https://raw.githubusercontent.com/cloudflare/workers-sdk/main/packages/miniflare/src/cf.ts)

Public upstream `main` and live docs are not immutable version attestations; installed-file inspection above anchors the relevant behavior to the actually resolved candidate version. No private project material was sent as a web search query.
