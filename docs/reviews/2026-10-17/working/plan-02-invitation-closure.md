# 02 — invitation closure: bounded implementation decision

The read-only Plan agent returned a source-scope recommendation but did not write a report (its agent policy was read-only). This parent record preserves its limitations and the subsequently inspected boundary.

## Findings and parent checks

- Production already exposes Better Auth's organization invitation endpoints. The full Root administrator/recipient UI and callback flow are not in the production-based candidate; copying just the UI or all of Root `auth.ts` would be inappropriate.
- Parent inspected Root's access middleware, invitation audit implementation, email service, invitation repository, and the relevant Root and candidate auth factories.
- Candidate `package.json` pins Better Auth and its CLI to **1.6.27**, matching the Root audit implementation's stated dispatch contract. Installed package/lock equality still requires execution preflight, not an upgrade.
- Candidate `db/control/schema.ts` exports `application.schema.ts`, which already defines `controlAuditEvents`. The action is text, not a new event enum. Exact migration provenance and remaining field compatibility must be checked from existing migration source before wiring; no database query or migration application is authorized.
- Root adds invitation access/audit hooks alongside its unrelated development mailbox adapter. The development-mail selection is explicitly excluded from extraction.
- Root's recipient wrapper checks permanent-session presence, matching email, pending status and expiry. It does **not** independently check `emailVerified`; do not describe that as an implemented wrapper check or invent a new policy. Actual signup/verification-return continuity remains separate.
- Root audit mutations are not atomic with plugin writes. Awaited audit errors can follow already-durable invitation/member mutations. Lifecycle audit events do not establish successful delivery.
- Root's existing audit specs use the installed Better Auth plugin with `memoryAdapter`, synthetic users and a fake sender. They do not require real accounts, a database, provider delivery, or a listener on the synthetic base URL.

## First implementation boundary

Implement and verify **existing invitation API directory protection and lifecycle auditing**, before sender/repository/UI work:

1. New `auth-organization-invitation-access.ts`: guard the two organization-wide invitation directory reads with authoritative current session and required organization permissions; preserve recipient lookup, own-organization discovery, slug/ID precedence and harmless empty discovery.
2. New `auth-organization-invitation-audit.ts`: fingerprint capability IDs; record created/resent/revoked/accepted/declined canonical lifecycle mutations, preserving Root's pinned dispatch and partial-durability semantics.
3. Minimal candidate `auth.ts` wiring: construct audit writer; add the before hook; call audit after hook before the unchanged root-bootstrap after-hook logic; add organization plugin hooks. Do not change sender, email verification, session/cookies, roles, providers or development auth.
4. Ordinary access/audit specs and a narrow factory-wiring regression; use memory/doubles only, never the real auth factory's database or network.

Preserve all 52 already-verified candidate paths. Verify migration/package prerequisites before edits; stop on an actual incompatibility instead of adding schema/dependencies.

This first backend boundary is **not** the full invitation feature, a usable new recipient UI, release approval or delivery acceptance. Follow sequentially with optional production sender and repository lifecycle, then Members/recipient UI, safe auth-return callbacks and localization. Existing runtime expiry/signup/provider gaps remain distinct and must not be concealed by unit evidence.

## Safety and evidence

No source edits, tests, account/invitation/email creation, runtime or database actions were performed by the Plan agent. Parent's checks above were public source reads only. The implementation uses the existing isolated candidate and standard project-pinned tests; no new private source/E2E/SDK harness, dependency installation, database fixture or deployment is implied.

## Recipient consent/privacy follow-on — parent source decisions

The API guard/audit and sender/repository boundaries are now independently verified (see their dedicated reports). The next slice is recipient consent and capability-path telemetry redaction, before administrator presentation and auth-return callbacks.

Parent read the actual recipient route/UI, role-presentation helper, redactor, hook/Sentry integrations, candidate Account layout and Sidebar.Inset. Two integration adaptations are explicitly authorized: the recipient component must not add a nested `main` inside Sidebar.Inset's existing main; and only anonymous requests to the canonical invitation route must redirect to sign-in before the Account parent's ordinary anonymous 403. Other Account anonymous denials stay 403, using the already-translated permanent-account message; permanent-user queries and data remain unchanged.

Telemetry extraction is deliberately smaller than Root: add organization-invitation redaction to existing log composition and both Sentry string paths, preserving the envelope walker/options and existing report redaction. Root's unrelated additional ambassador Sentry changes are excluded. No telemetry SDK initialization or actual server/auth requests are needed to test the helper and prove minimal wiring.

Add only the 11 recipient-owned message keys to the existing 22-key invitation domain across six locales. The new role-presentation module contains only the needed role function; the future administrator status function/messages remain out of scope. No administrator UI or signup/sign-in callback changes are included in this slice.
