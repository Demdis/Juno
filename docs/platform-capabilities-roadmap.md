# Open platform capabilities roadmap

**Status:** Proposed implementation roadmap
**Last updated:** 2026-08-31

This roadmap turns the Voxit competitive review into three concrete Juno capabilities:

1. deployment-wide OpenID Connect login and later organization SSO;
2. embeddable conversation voting through dedicated iframes; and
3. portable, privacy-classified data exports.

The detailed specifications are:

- [OpenID Connect and SSO](./authentication-oidc.md)
- [Iframe conversation voting](./conversation-iframe-voting.md)
- [Data exports](./data-exports.md)

These are independent product capabilities that share identity, authorization, privacy, and
repository foundations. They must not be implemented as one coupled release or by weakening the
existing platform, organization, and participant boundaries in [access-control.md](./access-control.md).

## Goals

- Remove SSO as an institutional procurement blocker.
- Let organizations publish Juno participation inside their own digital properties.
- Give organizations useful, documented, machine-readable ownership of their conversation data.
- Preserve Juno's stronger organization authorization, conversation flow, analysis, audit, and
  multilingual-content boundaries.
- Establish interoperable foundations without turning internal database shapes into public contracts.

## Non-goals

This roadmap does not initially provide:

- dynamic organization-specific identity providers or SCIM provisioning;
- a framework-neutral component SDK;
- authenticated or private participation entirely inside a third-party iframe;
- identity-bearing participant exports;
- a general public application API; or
- arbitrary third-party scripts inside Juno's voting origin.

Those are later extensions of the foundations defined here.

## Capability summary

| Capability           | First release                                        | Later extension                                                    |
| -------------------- | ---------------------------------------------------- | ------------------------------------------------------------------ |
| OpenID Connect       | One deployment-configured provider using Better Auth | Organization-specific SSO, domain discovery, recovery policy, SCIM |
| Iframe voting        | Public conversations without required authentication | Durable resume, authenticated/private embeds, host SDK             |
| Aggregate exports    | Viewer-authorized analysis JSON and statement CSV    | Additional presentation formats                                    |
| Organization exports | Pseudonymous single-conversation research ZIP        | Identity-bearing and organization-wide packages                    |

## Shared boundaries

| Capability           | Route boundary                 | Owning data boundary                            | Authority                                               |
| -------------------- | ------------------------------ | ----------------------------------------------- | ------------------------------------------------------- |
| OIDC protocol        | Existing `/api/auth/*` handler | Better Auth and control Postgres                | Better Auth account/session                             |
| OIDC UI              | `/auth` and later `/account`   | Better Auth APIs                                | Current session                                         |
| Canonical voting     | Existing voting route group    | Participant conversation repository             | Conversation participation resolver                     |
| Iframe voting        | Dedicated embed route group    | Same participant repository plus embed resolver | Conversation policy and embed configuration             |
| Public report export | Reporting route group          | Privacy-safe report resolver                    | Exact report visibility                                 |
| Research export      | Organization administration    | Request-bound organization export repository    | Explicit export permission                              |
| Identity export      | Organization administration    | Separate identity export operation              | Stronger permission, purpose, and recent authentication |

OIDC creates or resumes a Better Auth user. It does not grant organization membership, organization
roles, conversation grants, or platform permissions. Iframe voting remains another transport for the
same server-owned conversation state. Export routes never query organization Postgres directly.

## Decisions required before implementation

### OIDC admission and linking

Choose and document:

- existing-account-only, explicit signup, or just-in-time signup;
- trusted exact-email implicit linking versus authenticated explicit linking; and
- the provider-outage and local-password recovery policy.

The recommended first release permits a single operator-approved provider, exact normalized-email
linking only when both provider and local email are verified, and no different-email linking.

### Iframe identity and origin policy

The first public iframe release uses an origin-scoped opaque resume credential stored by the host
loader in first-party storage. Approved exact-origin host integrations may alternatively supply an
opaque external subject for continuity only; unsigned host subjects never authenticate or authorize.
Organization policy supports disabled, allowlisted exact/subdomain origins, or intentional embedding
anywhere, while each conversation placement remains explicitly enabled. Host-provided identity is
disabled for wildcard and unrestricted origins.

Do not rely on third-party cookies or weaken the normal Juno cookie policy. Authenticated and private
iframes require a separate top-level authorization handoff.

### Export classification

Approve distinct permissions for:

- pseudonymous research exports; and
- identity-bearing participant exports.

The recommended names are `conversationData:exportResearch` and
`participantData:exportIdentity`. Existing `participantData:export` wording is too ambiguous to own
both operations safely.

### Privacy and retention

Set policies for:

- generated export retention and cleanup;
- free-text and email flow-card answers;
- source-channel strings;
- future imported external-participant identifiers;
- individual projected map points; and
- iframe resume credentials.

Identity-bearing exports remain deferred until these policies and recent-authentication behavior are
implemented.

## Dependency map

```text
Authorization and data-classification decisions
  ├─ OIDC account-linking policy
  ├─ public aggregate export contract
  └─ public anonymous iframe MVP

Transport-neutral participation boundary
  └─ iframe voting
      └─ durable resume credentials
          └─ authenticated/private embed grants

Export schema and job/storage foundation
  ├─ pseudonymous research exports
  └─ identity-bearing exports

Participant metadata retention policy
  ├─ identifying flow cards in embeds
  ├─ identity-bearing exports
  └─ future external-participant exports
```

OIDC does not block aggregate exports or public anonymous iframe work. Authenticated/private embeds
should wait for a tested top-level authentication handoff. Identity-bearing exports are intentionally
last.

## Delivery sequence

### Phase 0 — contracts and threat models

- Approve OIDC signup and account-linking policy.
- Record the Better Auth generic-OAuth ID-token verification constraint.
- Approve allowed-origin normalization and default CSP behavior.
- Approve export classes, schema versioning, and retention; aggregate exports reuse `report:read`.
- Add fixtures that describe privacy-safe public report exports.

**Exit:** security and product decisions are explicit enough to write negative tests before UI work.

### Phase 1 — low-risk foundations

- Add viewer-authorized aggregate analysis JSON and statement CSV.
- Add one environment-configured OIDC provider behind a disabled-by-default setting.
- Refactor participation into a transport-neutral application boundary without changing canonical
  voting behavior.
- Establish a default non-embeddable CSP for ordinary Juno routes.

**Exit:** password authentication, canonical voting, reports, and current PNG export are unchanged
when the new capabilities are disabled.

### Phase 2 — first product releases

- Enable OIDC login against one validated provider.
- Release public anonymous iframe voting with organization origin policy, named conversation
  placements, a versioned host loader, and opaque resume credentials for public conversations that do
  not require authentication.
- Release asynchronous pseudonymous research exports for authorized organization owners/admins.

**Exit:** all three releases have authorization, privacy, browser, operational-logging, and rollback
coverage.

### Phase 3 — lifecycle and hardening

- Add explicit OIDC link/unlink UI and collision recovery.
- Add optional exact-origin host-provided continuity while keeping it separate from authentication.
- Add export expiry cleanup, download audit, schema compatibility fixtures, and realistic load tests.
- Conduct a focused security review of OIDC claims, redirect handling, CSP, messaging, and export
  leakage.

### Phase 4 — sensitive extensions

- Add organization-specific SSO and domain discovery.
- Add authenticated/private iframe grants through top-level authentication.
- Add identity-bearing participant exports.
- Add future imported-participant fields only after their model and retention policy exist.

## Operational release gates

### OIDC

- Validate callback URLs and forwarded deployment origins in staging.
- Confirm stable `sub`, email, name, and `email_verified` behavior from the chosen provider.
- Document provider outage and password recovery.
- Prove tokens and raw claims do not enter evlog, Sentry, organization events, or generated artifacts.

### Iframes

- Test with third-party cookies blocked in Chromium, Firefox, and WebKit.
- Test on a sample host served from a different origin.
- Verify disabled embeds and allowed-origin changes take effect immediately.
- Provide an accessible canonical-link fallback.

### Exports

- Establish private object storage, expiry cleanup, and monitoring.
- Benchmark against representative Themis-sized conversations.
- Verify memory-bounded generation and download.
- Preserve versioned schema compatibility fixtures.
- Manually inspect sample packages for accidental identity leakage.

## Measures of success

- A configured institutional identity provider can authenticate users without changing Juno ACLs.
- An approved host can embed canonical Juno voting without duplicated participant or vote logic.
- Authorized conversation viewers can download aggregate analysis data without participant-level
  leakage.
- An authorized organization can create a reproducible pseudonymous research package and validate its
  manifest and checksums.
- Disabling any capability restores the previous surface without data loss.

## Related documents

- [Development setup](./development.md)
- [Access control](./access-control.md)
- [Conversation voting](./conversation-voting.md)
- [Conversation administration](./conversation-administration.md)
- [Conversation reports](./conversation-reports.md)
- [Analysis and clustering](./analysis-clustering.md)
