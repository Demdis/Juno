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

- Rows: `platform_feedback` and `platform_feedback_comment` in the control database (migrations
  `0002_platform_feedback.sql` and `0003_platform_feedback_triage.sql`).
- Screenshots: the `ORGANIZATION_ASSETS` asset store under
  `platform-feedback/<feedbackId>/<screenshotId>`. Local Node development writes them under
  `.data/assets/` unless `JUNO_S3_ENDPOINT` is set.
- `POST /api/feedback` accepts multipart `path`, `body`, `context` and at most one screenshot
  (4 MiB). The image type is detected from its bytes.
- `GET /api/feedback/<feedbackId>/screenshots/<screenshotId>` serves a screenshot only to its
  submitter or a platform administrator (`404` otherwise, `no-store`).

## Triage

Each submission has a status: **Open** (new), **Done** (handled) or **Rejected** (will not act on
it). Changing it records who changed it and when, plus a `platform.feedback.status_changed` control
audit event. Platform administrators can also add and delete internal comments
(`platform.feedback.comment_added` / `comment_deleted` audit events; a deleted comment's text stays
in the audit event). Submitters never see the status or comments.

- **Platform admin → Feedback** (`/admin/feedback`) lists submissions newest first, filtered by
  status (Open by default). The detail page shows who, when, the page, pointed-at element, browser
  context, the screenshot and comments, with **Mark done**, **Reject** and **Reopen** buttons.
- The Admin MCP `juno_feedback` tool lists and reads the same records, and
  `juno_feedback_set_status`, `juno_feedback_add_comment` and `juno_feedback_delete_comment` triage
  it; see [admin-mcp.md](./admin-mcp.md).
