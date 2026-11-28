# Post-deployment checklist

Run this checklist after every staging or production deployment. Record the environment, deployed
revision, deployment time, and person performing the checks in the deployment record. This is a
living checklist: add representative checks as new user-facing or operational capabilities ship.

## Deployment integrity

- [ ] The intended revision and environment were deployed.
- [ ] All control and organization database migrations completed successfully.
- [ ] The home page and application health checks respond without server errors.
- [ ] No unexpected error spike appears in the deployment logs or Sentry (filtered to the
      deployed environment).

## Compatible application replacement

For the Node deployment, verify through the configured reverse proxy, not just directly on the
container. Keep site-specific endpoints and results in the operator's deployment record.

- [ ] Candidate `/readyz` checks both databases and the configured shared update transport.
- [ ] `/api/auth/ok` and sign-in respond successfully with forwarded IPv4 and IPv6 headers.
- [ ] An existing browser session remains usable; an open form is not unexpectedly reloaded.
- [ ] Live queries recover from clean stream closure and temporary connection failures.
- [ ] Existing frontend assets remain available after the traffic switch.
- [ ] A failed candidate leaves the previous compatible version serving traffic.
- [ ] Worker replacement drains current work and confirms replacement registration/heartbeat.

Database restoration, backup freshness, maintenance failures and infrastructure access checks belong
to the `juno-deployment` runbooks. Do not create test accounts or send test mail to real users without
an operator-approved smoke-test identity and destination.

## Security boundaries

- [ ] `GET /__dev`, `GET /__dev/users`, `GET /__dev/components`, `GET /__dev/sentry`, and
      `POST /__dev/auth/login` each return `404`.
- [ ] No development-login or browser-session credentials are present in deployed configuration.
- [ ] Authentication cookies are secure and are not exposed in responses, logs, or application UI.
- [ ] A signed-out user cannot open an authenticated account, organization, or platform route.

## Authentication smoke checks

- [ ] A new non-bootstrap user receives a verification email and cannot sign in before verification.
- [ ] A known verified user can sign in and sign out.
- [ ] Invalid credentials fail without revealing whether an account exists.
- [ ] Password recovery returns the same response for known and unknown addresses, and a delivered
      reset link changes the password exactly once.
- [ ] Resend delivery logs contain no unexpected rejections or bounces.
- [ ] An ordinary user cannot access platform-administrator functionality.
- [ ] Initial-environment bootstrap only: the first account is verified and has the
      `platformAdmin` role, while the next account does not.

## Organization and voting smoke checks

These checks become required as their corresponding features are implemented.

- [ ] A multi-organization user sees the organization selected by the URL and membership, not stale
      session state.
- [ ] An organization member cannot read another organization's data.
- [ ] An authorized organization administrator can move a conversation through draft → open →
      closed → open → draft, and each transition appears exactly once in organization history.
- [ ] A stale or unauthorized lifecycle request changes neither the conversation nor its history.
- [ ] A participant can only see conversations in which that participant voted.
- [ ] A submitted vote cannot be changed through either the UI or API.
