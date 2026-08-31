# OpenID Connect authentication and SSO

**Status:** Proposed product and engineering specification
**Last updated:** 2026-08-31
**Roadmap:** [Open platform capabilities](./platform-capabilities-roadmap.md)

This document defines how Juno should add OpenID Connect login through the existing Better Auth
boundary. The first release supports one deployment-configured identity provider. Dynamic
organization-specific SSO is a later phase.

## Goals

- Let users authenticate through an operator-approved OpenID Connect provider.
- Preserve Better Auth as the sole owner of users, external accounts, sessions, and protocol routes.
- Preserve Juno's existing platform, organization, and participant authorization boundaries.
- Support a safe migration from verified local accounts to linked OIDC identities.
- Keep password authentication available until an explicit recovery policy replaces it.

## Non-goals

The first release does not provide:

- organization-managed identity-provider configuration;
- role or organization-membership provisioning from OIDC claims;
- SCIM;
- arbitrary provider registration from browser input;
- refresh-token-backed calls to third-party APIs; or
- a parallel Juno implementation of OAuth state, callback, or token exchange.

## Existing boundary

Better Auth is configured in
[`src/lib/server/auth.ts`](../src/lib/server/auth.ts) and mounted beneath `/api/auth` by the existing
SvelteKit handler. Its control schema already has the Better Auth external-account relation keyed by
provider and provider account ID.

OIDC authentication creates or resumes a Better Auth user and session. It never directly grants:

- a platform role;
- an organization membership or role;
- a conversation access grant; or
- a conversation participant.

Participant resolution and anonymous-account merging remain Juno-owned. After authentication, the
normal conversation entry path resolves the canonical organization participant and runs the existing
idempotent merge behavior. OIDC callbacks must not move votes, answers, statements, source
attribution, or participant records themselves.

The root-administrator bootstrap hook currently observes email signup/sign-in paths only. OIDC must
not accidentally broaden that bootstrap condition; platform administration remains explicit.

## Better Auth 1.6.27 integration

Use `genericOAuth(...)` from `better-auth/plugins` with one fixed configuration entry.

The installed implementation provides:

```text
POST /api/auth/sign-in/oauth2
GET  /api/auth/oauth2/callback/[providerId]
POST /api/auth/oauth2/link
```

Relevant local package sources are:

- `node_modules/better-auth/dist/plugins/generic-oauth/types.d.mts`
- `node_modules/better-auth/dist/plugins/generic-oauth/routes.mjs`
- `node_modules/better-auth/dist/oauth2/link-account.mjs`

Better Auth persists `providerId` together with the provider's subject/account ID. A provider ID is
therefore a durable code-owned identifier. Never rename it after launch or reuse it for another
issuer.

Configure:

- scopes `openid`, `profile`, and `email`;
- authorization-code response type;
- PKCE;
- issuer validation when the provider supports RFC 9207 callback issuer identification;
- no offline access for login-only use; and
- encrypted OAuth token persistence through `account.encryptOAuthTokens`.

### User-info verification requirement

Better Auth 1.6.27's generic OAuth default prefers `decodeJwt(tokens.idToken)` when an ID token is
present. Decoding a JWT does not verify its signature, issuer, audience, expiry, or nonce. Juno must
not rely on that default profile mapping for a generic provider.

The first release requires a standards-compliant HTTPS UserInfo endpoint and a custom `getUserInfo`
implementation that:

1. sends the access token only to the configured UserInfo endpoint;
2. requires a non-empty stable `sub`;
3. requires email and a usable display name;
4. lowercases and normalizes email;
5. accepts `email_verified` only when it is the boolean `true`;
6. returns the provider subject as the Better Auth external account ID; and
7. never logs tokens or the raw profile.

If a provider has no UserInfo endpoint, support remains deferred until Juno verifies the ID token
cryptographically against issuer metadata and JWKS, including signature, issuer, audience, expiry,
nonce, and authorized-party checks.

## Configuration

Add deployment configuration equivalent to:

```text
OIDC_ENABLED
OIDC_PROVIDER_ID
OIDC_DISPLAY_NAME
OIDC_ISSUER
OIDC_DISCOVERY_URL
OIDC_USERINFO_URL
OIDC_CLIENT_ID
OIDC_CLIENT_SECRET
OIDC_ALLOW_SIGN_UP
```

Rules:

- `OIDC_PROVIDER_ID` is selected and stabilized by Juno operators.
- All endpoints use HTTPS outside explicit local development.
- The discovery document's issuer must exactly match the configured issuer.
- Discovered authorization, token, JWKS, and UserInfo endpoints must be validated before use.
- Discovery and UserInfo fetching must reject loopback, private, link-local, and otherwise unsafe
  destinations outside development to prevent SSRF.
- No discovered endpoint may override Juno's callback origin.
- The callback registered at the provider is exactly:

```text
https://[juno-origin]/api/auth/oauth2/callback/[providerId]
```

Add non-secret names and local placeholders to runtime types and example configuration. Never commit a
client secret or print resolved OIDC configuration containing credentials.

## Account admission and linking

OIDC external-account linking and Juno participant linking are separate operations:

1. Better Auth links an OIDC subject to one Better Auth user.
2. Juno later merges that authenticated user's prior anonymous conversation activity through its
   existing participant-account-link repository.

### Recommended first-release policy

- `account.accountLinking.enabled: true`
- `account.accountLinking.allowDifferentEmails: false`
- `account.accountLinking.requireLocalEmailVerified: true`
- `account.accountLinking.updateUserInfoOnLink: false`
- local name and email remain authoritative after linking
- an external account already linked to another user is rejected

A provider may enter Better Auth's trusted-provider list only after its issuer, UserInfo behavior,
claim verification, and operator control have been validated. A trusted enterprise provider may then
implicitly link to an existing local account only when the normalized email matches exactly and both
sides are verified.

For any provider not eligible for implicit trust, set `disableImplicitLinking: true`. The user must
first authenticate locally and explicitly link OIDC from account settings.

Never enable different-email linking in the first release.

### Signup decision

Choose one policy before implementation:

- **Existing account only:** set `disableSignUp`; OIDC can only resume/link provisioned users.
- **Explicit OIDC signup:** set `disableImplicitSignUp`; a distinct onboarding action passes
  `requestSignUp`.
- **Just-in-time signup:** allow the provider to create an ordinary account automatically.

The recommended institutional default is explicit signup or existing-account-only. OIDC login is not
organization provisioning; a newly created user receives no organization membership automatically.

## Routes and user experience

Keep Better Auth's protocol endpoints unchanged. Application orchestration belongs in existing
surfaces:

```text
/auth/sign-in
/account/settings          later link/unlink phase
```

The sign-in page adds a named OIDC action or button that:

1. validates any return destination with the existing safe-local-redirect policy;
2. uses the fixed provider ID from server configuration;
3. calls Better Auth's `signInWithOAuth2` API;
4. supplies safe callback, new-user, and error destinations; and
5. redirects to the returned authorization URL.

The browser must never submit issuer, discovery URL, client ID, scopes, or provider ID.

A later account-settings surface may list linked authentication methods and provide explicit link and
unlink operations. It must prevent unlinking the user's final usable sign-in method unless a password
or another verified provider remains.

Do not add a custom Juno callback route. Better Auth owns callback state, PKCE, token exchange,
external-account uniqueness, session issuance, and protocol errors.

## Security invariants

- OIDC authentication never grants a platform or organization role.
- Provider configuration is server-owned and deployment-scoped.
- Callback and error destinations are local allowlisted URLs.
- Tokens, authorization codes, raw claims, state, and nonce values never enter application logs,
  Sentry, organization events, or URLs beyond Better Auth's required protocol exchange.
- A provider subject is stable only within its configured issuer/provider ID.
- Exact verified-email matching is the maximum implicit-linking policy in the first release.
- Account linking cannot merge two Better Auth users or two external subjects silently.
- Juno participant merging remains idempotent, organization-scoped, and privilege-preserving.
- Password recovery remains usable unless an explicit operator recovery process replaces it.

## Implementation phases

### 1. Provider compatibility spike

- Verify discovery, issuer, UserInfo, PKCE, callback, and proxy-origin behavior in staging.
- Confirm stable `sub`, email, name, and `email_verified` claims.
- Confirm logout and provider outage behavior.

### 2. Environment-configured login

- Add the generic OAuth plugin and validated configuration.
- Add custom UserInfo mapping and token encryption.
- Add the disabled-by-default sign-in control and error states.

### 3. Account lifecycle

- Add explicit link/unlink controls.
- Add collision and recovery UX.
- Finalize existing-account versus signup policy.

### 4. Organization SSO

Add organization-owned provider configuration only through a separate design covering encrypted
secrets, issuer allowlisting, domain routing, enforced SSO, break-glass recovery, configuration audit,
and safe provider retirement.

### 5. Provisioning

Consider SCIM separately. OIDC proves identity; it does not define organization membership or roles.

## Validation

- Disabled OIDC leaves email/password and anonymous authentication unchanged.
- Authorization uses PKCE and the exact registered callback.
- External or malformed return destinations are rejected.
- Missing `sub`, email, name, or verified-email evidence fails according to policy.
- The same provider and subject resume the same Better Auth user.
- One provider subject cannot attach to two users.
- Same-email linking follows the configured trust policy; different-email linking fails.
- OIDC signup produces no organization or platform authority.
- OIDC sign-in followed by conversation entry invokes the normal participant merge exactly once.
- Retried callback and linking operations remain idempotent.
- Tokens and raw claims do not appear in evlog, Sentry, organization events, or error pages.
- Staging callback generation is correct behind both Node and Cloudflare deployment origins.

## Likely implementation files

```text
src/lib/server/auth.ts
src/routes/(auth)/auth/sign-in/+page.server.ts
src/routes/(auth)/auth/sign-in/+page.svelte
src/routes/(account)/account/settings/+page.server.ts
src/app.d.ts
.dev.vars.example
wrangler.jsonc
compose.staging.yaml
```

## Open decisions

- Which provider is the first compatibility target?
- Existing-account-only, explicit signup, or just-in-time signup?
- Is the first provider trusted for exact verified-email implicit linking?
- What local-password or operator recovery path remains available?
- When does organization-specific SSO become necessary?

## Related documents

- [Access control](./access-control.md)
- [Product decisions](./product-decisions.md)
- [Development setup](./development.md)
- [Iframe conversation voting](./conversation-iframe-voting.md)
