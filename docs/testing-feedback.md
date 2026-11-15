# Testing-phase feedback

During the testing phase, any signed-in, non-anonymous account can send app feedback with an
automatic screenshot.

## Where users find it

- **Send feedback** in the sidebar user menu (account, organization admin and platform admin).
- **Send feedback** in the conversation language picker while voting. Signed-in voters see the
  picker even when a conversation has only one language.

The overlay asks the user to click the part of the page the feedback is about, or choose
**Whole page**. It then captures the visible viewport with `@zumer/snapdom` (the overlay itself is
excluded, the clicked spot is marked with a red dot), and the user types a note and sends it.
Diagnostics stored with it: page path, pointed-at element (CSS path and text), viewport, scroll,
browser user agent and UI locale. These are client-reported and never used for authorization.

Users cannot list feedback, comment on it, or see anyone else's.

## Storage and access

- Rows: `platform_feedback` in the control database (migrations `0002_platform_feedback.sql` and
  `0003_platform_feedback_resolution.sql`).
- Screenshots: the `ORGANIZATION_ASSETS` R2 bucket under
  `platform-feedback/<feedbackId>/<screenshotId>`. Local Node development writes them under
  `.data/assets/` unless `JUNO_S3_ENDPOINT` is set.
- `POST /api/feedback` accepts multipart `path`, `body`, `context` and at most one screenshot
  (4 MiB). The image type is detected from its bytes.
- `GET /api/feedback/<feedbackId>/screenshots/<screenshotId>` serves a screenshot only to its
  submitter or a platform administrator (`404` otherwise, `no-store`).

## Triage

- **Platform admin → Feedback** (`/admin/feedback`) lists submissions newest first with an
  Open/Done status; the detail page shows who, when, the page, pointed-at element, browser context
  and the screenshot.
- **Mark as done** on the detail page records when and which platform administrator resolved the
  feedback (`resolved_at`, `resolved_by_user_id`); **Reopen** clears both.
- The Admin MCP `juno_feedback` tool lists and reads the same records, including `resolvedAt`, but
  cannot change them; see
  [admin-mcp.md](./admin-mcp.md).
