# Release connectivity check

Read-only, bounded HTTPS HEAD probes; no API, deployment, SSH, service, network configuration, or local application changes. TLS verification remained enabled. Raw output was captured only in restrictive temporary files; no headers or addresses are reproduced here.

## Aggregate evidence

| Target | Ordinary route, `-4` / `-6` HTTP | Explicit proxy bypass, `-4` / `-6` HTTP | Bypass total seconds, `-4` / `-6` |
|---|---|---|---|
| Public control | 200 / 200 | 200 / 200 | 0.133 / 0.136 |
| Staging | 303 / 303 | 303 / 303 | 0.296 / 0.414 |
| Production | 303 / 303 | 303 / 303 | 0.285 / 0.414 |
| Coolify public front | 302 / 302 | 302 / 302 | 0.408 / 0.411 |

All curl exits were zero. Ordinary-route totals were 0.151–1.515 seconds. Each command used a 5-second connection timeout and 8-second overall limit, without following redirects.

System resolver: each target returned one IPv4 address and zero IPv6 addresses. Staging, production, and the public management front resolved to the same address (address withheld). Successful `-6` flag probes do not independently prove native IPv6 transport, given the resolver observation.

Read-only Tailscale inspection yielded UNKNOWN backend/target-peer state; no offline inference is supported.

## Conclusion and next action

The earlier timeouts are not currently reproducible. General local HTTPS connectivity and the three remote public entry points currently respond. No demonstrated IPv4-only, IPv6-only, or proxy-only failure; the historical cause remains UNKNOWN. Shared resolution alone is not evidence that a server failed.

Verified safe command-scoped routing option: `curl --noproxy '*' -4 --head --connect-timeout 5 --max-time 8 URL` (keep normal TLS verification). Ordinary routing also succeeds, so bypass is an available diagnostic option, not a proven necessary fix. The release operator can resume its own authorized staging/release checks; these public redirects do not verify API authentication, SSH reachability, migrations, deployed version, or deployment completion.
