# Organization admin polish

**Status:** Implemented locally, English copy pending translation
**Recorded:** 2026-08-19
**Tracker:** dex task `cnmor5qn`

Product boundaries stay in [conversation-administration.md](./conversation-administration.md) and
[conversation-voting.md](./conversation-voting.md). This document only records the requested local
polish, the current code, and the intended change for each item.

Implement in English first. Do not run `/translate changes` until a user-facing slice is finalized.

## Requested outcome

1. Fix selected/highlight contrast on the organization admin dashboard so selected text stays readable.
2. Replace the dashboard's single large "View conversations" action with smaller actions and a short
   list of current draft/open conversations.
3. Show participant count on the conversation overview stat cards.
4. Add participants to the conversation activity chart and let the administrator choose which series
   the chart shows.
5. Add hardcoded predefined rejection reasons with a string `type` plus stored `value`, and keep a
   free-text **Other** path.
6. Preview special/flow cards in the create/edit form from the values currently entered on screen.
7. Swap voting controls to **Agree**, **Skip**, **Disagree**.

Out of scope unless a later item explicitly needs it:

- a rejection-reason table or organization-editable catalog
- live "currently online" participant counts
- participant columns on the full conversations table
- localization of the new copy
- Paper artboard updates
- changing vote values, card contracts, or persistence semantics

## Suggested order

Take these as separate slices. Each should be commitable on its own.

1. Voting button order
2. Dashboard highlight contrast
3. Dashboard conversation actions and draft/open list
4. Conversation overview participant card
5. Activity chart participant series and metric toggle
6. Predefined rejection reasons
7. Special-card live preview

---

## 1. Voting button order

### Current behavior

Statement and agreement cards render **Disagree**, **Skip**, **Agree**.

- [src/lib/components/voting/statement-voting-card.svelte](../src/lib/components/voting/statement-voting-card.svelte)
- [src/lib/components/voting/agreement-card.svelte](../src/lib/components/voting/agreement-card.svelte)

On small screens skip uses `order-3` so the two choice buttons sit on the first row. Desktop uses
DOM order.

Canonical answer values stay `agree | skip | disagree`. Do not change
[src/lib/conversation-voting/voting-buttons.ts](../src/lib/conversation-voting/voting-buttons.ts)
or `data-action` names. The voting shell measures buttons by those names and does not assume left
to right.

### Change

Render **Agree**, **Skip**, **Disagree** in both cards. Keep the mobile skip-centering layout.

### Files

- `src/lib/components/voting/statement-voting-card.svelte`
- `src/lib/components/voting/agreement-card.svelte`
- `src/lib/components/voting/statement-voting-card.svelte.spec.ts`
- `src/lib/components/voting/agreement-card.svelte.spec.ts`
- `src/lib/dev/component-playground/scenarios/voting-buttons.scenario.svelte` if it documents visual
  order

### Done when

- Desktop and mobile both show Agree, Skip, Disagree.
- Clicking still submits the same canonical values.
- Component tests assert the visible order.

---

## 2. Dashboard selected/highlight contrast

### Current behavior

On `/o/[organizationSlug]/admin`, selecting something makes the text hard or impossible to read.
This was noticed after recent color-token work.

Likely sources, in order:

- selected/active sidebar items in
  [src/lib/components/organization-admin-sidebar.svelte](../src/lib/components/organization-admin-sidebar.svelte)
  and [src/lib/components/ui/sidebar](../src/lib/components/ui/sidebar)
- pressed filter/action styles that use `bg-foreground` + `text-background`
- `focus:bg-accent` / `data-active` combinations
- missing `::selection` styles against the new forest/mist tokens in
  [src/routes/layout.css](../src/routes/layout.css)

Tokens today:

- light accent `#c8dce9` on `#183a2a`
- selected chips on the conversations list use `aria-pressed:bg-foreground aria-pressed:text-background`

Do not guess from code alone. Open `/o/demo/admin` in the browser, select the visible controls and
text, and fix the actual unreadable combination.

### Change

Keep selected/active/pressed/text-selection states readable on the organization admin dashboard and
the same admin chrome. Prefer existing token pairs (`primary`/`primary-foreground`,
`accent`/`accent-foreground`) over one-off colors.

### Files

- `src/routes/layout.css`
- `src/lib/components/organization-admin-sidebar.svelte`
- `src/lib/components/ui/sidebar/*`
- any dashboard or shared chip/button class that inverts foreground/background badly

### Done when

Selected sidebar items, focused controls, and highlighted/selected text on
`/o/[organizationSlug]/admin` remain readable in light mode. Check dark mode if the same tokens are
shared.

---

## 3. Dashboard conversation actions and draft/open list

### Current behavior

[src/routes/(org)/o/[organizationSlug]/admin/+page.svelte](<../src/routes/(org)/o/[organizationSlug]/admin/+page.svelte>)
shows four summary cards and one default-size **View conversations** button. It does not list
conversations and has no create action.

The full inventory already exists at
`/o/[organizationSlug]/admin/conversations`.

Overview data comes from `getOverview()` in
[src/lib/server/repositories/organizations.ts](../src/lib/server/repositories/organizations.ts)
and only returns counts.

### Requested UI

On the organization admin dashboard:

- smaller buttons, not the current large primary
- **Create conversation**
- **See all conversations**
- a short list of currently **draft** and **open** conversations
- another **See all conversations** control in the same style as the list actions

Suggested layout:

- header actions: small **Create conversation** and small **See all conversations**
- card or list of draft/open conversations, newest first
- footer/list action: the same small **See all conversations** control

Do not dump the full searchable/filterable inventory onto the dashboard. Closed and archived stay
on the conversations page.

### Data

Extend the dashboard load path, do not add a parallel query in the route.

Preferred: `getOverview()` also returns a compact `currentConversations` list, or the page load
calls the existing `listConversations()` and filters to `draft | open` in the page. Prefer one
repository method that already authorizes the organization.

Each list row needs at least:

- title
- slug
- status (`draft` or `open`)
- href to `/o/{organizationSlug}/admin/conversations/{conversationSlug}`

Optional but useful if already cheap from `listConversations()`: statement, pending, and vote
counts. Do not add a new participant query just for this list.

Hide **Create conversation** unless `permissions.canCreateConversation` is true, matching the
conversations page.

### Files

- `src/routes/(org)/o/[organizationSlug]/admin/+page.svelte`
- `src/routes/(org)/o/[organizationSlug]/admin/+page.server.ts`
- `src/lib/server/repositories/organizations.ts` only if the overview payload needs the list
- English copy in the page until translation finalization

### Done when

The dashboard has small create and see-all actions, shows current draft/open conversations, and
still sends the administrator to the existing conversations inventory for the full list.

---

## 4. Conversation overview participant card

### Current behavior

Conversation overview
[src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/+page.svelte](<../src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/+page.svelte>)
shows three cards: statements, pending review, votes.

`findConversationBySlug()` computes `statementCount`, `pendingStatementCount`, and `voteCount`. It
does not count participants.

Live "active now" counting exists only in the participant conversation repository
(`conversation_participant_activity` leases). That is the wrong metric for this card.

### Requested UI

Add a fourth card: **Participants**.

Count distinct participants who have taken part in this conversation. Use accepted
`conversation_card_submission` rows for `(organization_id, conversation_id)` and count distinct
`participant_id`. That includes people who answered flow cards as well as people who voted.

Do not use the five-minute activity lease.

Keep the existing statement, pending, and vote cards.

### Files

- `src/lib/server/repositories/organizations.ts` (`findConversationBySlug`)
- `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/+page.svelte`
- `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/+layout.server.ts`
  if it is the page that exposes `conversation.voteCount`
- statement list/detail only if they reuse the same conversation summary type and break

### Done when

The conversation admin overview shows statements, pending review, votes, and participants. The
participant number is the durable distinct-participant count for that conversation.

---

## 5. Activity chart metric toggle

### Current behavior

The same conversation overview builds a cumulative timeline of statements and votes in
[src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/+page.server.ts](<../src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/+page.server.ts>).

[src/lib/components/conversation-activity-chart.svelte](../src/lib/components/conversation-activity-chart.svelte)
always draws both series. The header legend is display-only.

`listConversationActivity()` returns statement created-at and vote cast-at timestamps only.

### Requested behavior

The chart should be able to show **statements**, **votes**, or **participants**. The administrator
chooses which series is active. One series at a time is enough; do not keep overlaying two axes
once the toggle exists.

Use LayerCake as the current chart already does. A simple segmented control or the existing legend
turned into toggle buttons is enough.

Participant points are cumulative distinct participants. Use each participant's first accepted
submission time (`min(conversation_card_submission.submitted_at)` grouped by participant). Fold
those events into the same timeline builder as statements and votes.

### Data shape

```ts
type ActivityPoint = {
	at: number;
	statements: number;
	votes: number;
	participants: number;
};

type ActivityMetric = 'statements' | 'votes' | 'participants';
```

Keep the unused series on the point so the toggle can switch without another server round-trip.

### Files

- `src/lib/server/repositories/organizations.ts` (`listConversationActivity`)
- `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/+page.server.ts`
- `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/+page.svelte`
- `src/lib/components/conversation-activity-chart.svelte`

### Done when

The overview chart can show statements, votes, or participants. The selected metric owns the line,
axis, tooltip, and header count. Empty conversations still show the existing empty state.

---

## 6. Predefined rejection reasons

### Current behavior

Rejecting a pending statement requires a free-text `rejectionComment` (1–2000 characters).

- UI: conversation overview reject form
- action: `?/reject` in the conversation `+page.server.ts`
- repository: `moderateStatement({ decision: 'rejected', rejectionComment })`
- storage: `statement.rejection_comment`
- events: `statement.moderation.rejected` stores `rejectionCommentBefore/After`

There is no reason catalog, type, or variant.

### Product rule

Keep this simple. Do **not** add a predefined-rejections table. Hardcode a small catalog now; more
types can be added later as strings.

Each catalog entry has:

- `type`: stable string identifier, not a SQLite enum
- `value`: the comment stored when that reason is chosen

The moderator can still choose **Other** and type a custom comment. Custom input is stored as
`type: 'other'` plus the typed value.

When a predefined reason is used, persist both the type and that predefined value. Do not store
only the type.

### Initial catalog

```ts
export const statementRejectionReasons = [
	{ type: 'question', value: 'This is a question, not a statement.' },
	{ type: 'vulgar', value: 'This statement is vulgar or abusive.' },
	{ type: 'out_of_context', value: 'This statement is out of context for the conversation.' },
	{ type: 'other', value: '' }
] as const;
```

Wording can stay English for now. `other` has no predefined sentence; the moderator must type one.

### Storage

Add a nullable text column, not a check-constrained enum:

```text
statement.rejection_type    text null
statement.rejection_comment text null   # already exists; this remains the stored value
```

Rules:

- rejected + predefined type: `rejection_type` is the catalog type, `rejection_comment` is the
  catalog value
- rejected + other: `rejection_type = 'other'`, `rejection_comment` is the typed text
- published/approved: both null
- existing rejected rows: treat missing type as `other` and keep the current comment

Add the next organization migration after the current latest (`0019_pending_statement_visibility`
is present in `drizzle/organization/` even though the journal currently stops at `0016`). Coordinate
with whoever owns in-progress schema work before generating or rewriting snapshots. Do not
regenerate or delete unrelated migrations.

Suggested files:

- `src/lib/statement-rejection.ts` for the catalog, type, and helpers
- `drizzle/organization/0020_add_statement_rejection_type.sql`
- schema in `src/lib/server/db/organization/conversations.schema.ts`

### UI

On the reject form:

- show the predefined reasons as selectable choices
- selecting one fills/uses its value and does not require extra typing
- selecting **Other** keeps the textarea required
- submit `rejectionType` and `rejectionComment`

On statement list and statement detail, show the stored comment and, when present, the type. Old
rows without a type still show the comment.

### Server / events

- validate type against the hardcoded catalog
- predefined types must use the catalog value, not client-supplied wording
- `other` still requires a non-empty comment, max 2000
- unknown type fails validation
- `moderateStatement` persists `rejectionType` and `rejectionComment`
- append both on `statement.moderation.rejected`

Keep `rejection_comment` as the human-readable value so older UI and events stay meaningful.

### Files

- `src/lib/statement-rejection.ts` (new)
- `src/lib/server/db/organization/conversations.schema.ts`
- next organization migration and journal/snapshot, only if the migration owner agrees
- `src/lib/server/repositories/organizations.ts`
- `src/lib/server/organization-events.ts`
- conversation overview `+page.svelte` and `+page.server.ts`
- `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/+page.svelte`
- `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/[statementId]/+page.svelte`

### Done when

A moderator can reject with one click from a predefined reason, or type an Other comment. Stored
rows have a string type plus the value that was actually applied. Existing comments remain readable.

---

## 7. Special-card live preview

### Current behavior

Create/edit special cards share
[src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/flow/card-form.svelte](<../src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/flow/card-form.svelte>).

The form already has a two-column grid with an empty right column (`xl:grid-cols-[minmax(0,1fr)_20rem]`),
but nothing renders the participant card from the current inputs.

Participant rendering already exists:

- [src/lib/components/voting/conversation-card-renderer.svelte](../src/lib/components/voting/conversation-card-renderer.svelte)
- [src/lib/conversation-voting/schemas.ts](../src/lib/conversation-voting/schemas.ts)
- [src/lib/server/conversation-flow-card-config.ts](../src/lib/server/conversation-flow-card-config.ts)

### Change

As the administrator types, render the special card from the current on-screen values. The preview
must follow the input, not the last saved config.

Build a temporary `ConversationCard` with a preview `cardInstanceId` and the current title, body,
prompt, options, required flag, and kind-specific fields. Parse it with `conversationCardSchema` or
the same helpers the server uses so invalid partial input fails softly instead of crashing.

Render through `ConversationCardRenderer` with `disabled` / no-op `onanswer` so the preview cannot
submit.

Incomplete required fields can show a placeholder state rather than a broken card.

### Files

- `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/flow/card-form.svelte`
- `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/flow/card-form.svelte.spec.ts`
- create/edit pages only if they need to pass extra preview context

Do not persist preview state. Do not change flow-card create/replace repositories for this item.

### Done when

Creating or editing any special card kind shows a live participant-shaped preview of the values
currently entered on the form.

---

## Implementation constraints

- Authorize in the existing request-bound organization repository. Do not query the organization
  database from the route.
- Do not accept organization IDs or participant counts from the browser.
- Durable moderation still appends a typed organization event in the same logical write.
- No `$effect` for derived preview, chart metric, or list filtering. Use `$derived`, bindings, and
  event handlers.
- Use existing shadcn controls.
- Do not reset, rewrite, or reformat unrelated in-progress schema, auth, or avatar work.
- If a slice needs a migration, add a forward migration. Do not regenerate the organization
  baseline or delete someone else's journal entries.

## Verification per slice

Run only the checks that belong to the slice, then a broader pass before handoff:

- focused component or repository tests for the files touched
- `pnpm check` if types or Svelte files changed
- browser check with `./dev-cli` for dashboard, conversation overview, reject form, flow-card
  editor, and voting buttons
- `./dev-cli logs` if a server path misbehaves

Do not translate until the English UI for that slice is settled.
