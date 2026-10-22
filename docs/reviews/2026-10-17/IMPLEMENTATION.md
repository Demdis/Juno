# Implementation handoff conventions

These are **review-derived tickets**, not a claim that the recorded issues still reproduce on the
current branch. Before implementing a ticket, open its evidence, confirm the current behavior, and
read the relevant product docs. Acceptance checks summarize the intended outcome; they are not
pre-existing automated tests. Suggested implementation order is editorial, not a priority agreed in
the recordings. Do not turn an open design question into a product decision without confirmation.

## Repository starting points

Start with [development](../../development.md) and the repository's `AGENTS.md`.

| Area                                     | Product/engineering docs                                         | Implementation entry points                                                                                                                                                                                                                          |
| ---------------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Participant cards, voting, results       | [Conversation voting](../../conversation-voting.md)              | `src/routes/(org)/o/[organizationSlug]/(voting)/c/[conversationSlug]/`; `src/lib/components/voting/`; `src/lib/conversation-voting/`; `src/lib/server/conversation-participation.ts`; `src/lib/server/repositories/participant-conversation.ts`      |
| Organization/conversation administration | [Administration](../../conversation-administration.md)           | `src/routes/(org)/o/[organizationSlug]/admin/`; `src/lib/server/repositories/organizations.ts`; `src/lib/server/repositories/request-organizations.ts`                                                                                               |
| Auth and permissions                     | [Access control](../../access-control.md)                        | `src/lib/server/auth.ts`; `src/lib/server/organization-authorization.ts`; `src/lib/server/auth-permissions.ts`; `src/routes/(auth)/auth/`                                                                                                            |
| Public/admin reports, saved variants     | [Reports](../../conversation-reports.md)                         | `src/lib/server/repositories/conversation-reports.ts`; `src/lib/server/conversation-report-access.ts`; `src/lib/public-report/`; participant `.../c/[conversationSlug]/report/`, admin `.../conversations/[conversationSlug]/report/` and `reports/` |
| Analysis and publication                 | [Clustering](../../analysis-clustering.md)                       | `src/lib/server/analysis-results.ts`; `src/lib/server/conversation-analysis-request.ts`; `services/analysis-worker/`                                                                                                                                 |
| UI and language                          | [Frontend](../../frontend-conventions.md), [i18n](../../i18n.md) | Existing `src/lib/components/ui/`; Paraglide platform copy versus organization-authored content translations                                                                                                                                         |

The paths above were located in the current repository; they are navigation aids, not assertions
about the cause of any recorded problem. Historical polish notes and planning documents can overlap
these tickets without proving implementation status.

## Guardrails for the next agent

- Authorize every route/remote function; parent-layout access is not sufficient.
- Keep participant, organization-admin, and platform-admin repositories separate. Extend the owning
  repository instead of adding direct route database access.
- Participant commands validate canonical server state and return complete next state. Preserve
  immutable history and append typed organization events for durable admin changes.
- Prefer existing shadcn controls, semantic HTML, and event handlers/derived state rather than effects.
- Use `./dev-cli` for authenticated browser verification and unified runtime logs.
- Implement in English first. Before handing off a user-facing implementation, follow the project
  `/translate changes` skill; this review artifact itself does not introduce application UI copy.
- Keep source videos out of Git; do not overwrite the supplied originals.
