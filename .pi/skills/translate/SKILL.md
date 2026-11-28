---
name: translate
description: Audit and translate Juno user-facing UI copy before a commit or handoff. Use when the user says translate, asks to finalize localization, prepares a user-facing change for commit, or invokes /skill:translate. Finds temporary hardcoded copy, organizes Paraglide messages into focused domains, translates every supported locale, and verifies completeness without translating organization-authored conversation content.
---

# Translate Juno UI

Use this as a **finalization workflow**, not as a requirement to translate every phrase while a feature is still being designed. Temporary hardcoded English is acceptable during iteration. Before a user-facing change is committed or handed off as complete, run this workflow.

Read `docs/i18n.md` before editing.

## Scope

Interpret the optional user argument as follows:

- no argument or `changes`: audit all staged and unstaged changes relative to `HEAD`;
- `staged`: audit `git diff --cached` only;
- `all`: audit every production user-facing surface in the repository;
- any path or feature name: audit that scope plus its reusable components and server-returned messages.

Never reset, clean, stage, or commit the worktree. Other agents may be editing concurrently.

## Source of truth

- Read supported UI locales and the base locale from `project.inlang/settings.json`; never maintain a second locale list.
- English is the source language.
- Paraglide owns application interface chrome.
- Organization-authored content—conversation titles, descriptions, statements, prompts, options, cluster labels, and summaries—belongs to the content-translation model, not Paraglide. Report missing content-translation capabilities instead of hiding them in UI message files.
- Do not edit generated files under `src/lib/paraglide` directly.
- Do not touch database migrations as part of UI translation.

## Workflow

### 1. Audit the actual user-facing surface

Inspect the selected diff or scope and follow imports into reusable components. Find temporary hardcoded copy in:

- visible Svelte text;
- button and link labels;
- headings, descriptions, empty states, toasts, and dialogs;
- placeholders, hints, validation, and error messages;
- `aria-label`, `title`, alt text, and other accessibility copy;
- server messages that are rendered to users;
- metadata such as user-facing page titles and descriptions.

Ignore test fixtures, development-only labels, CSS classes, logging, event names, database values, developer errors, and organization-authored content unless they are genuinely shown as platform chrome.

### 2. Organize messages by ownership

Use small feature domains under `messages/`; do not create one giant locale file. Add a path pattern to `project.inlang/settings.json` when introducing a domain.

Message IDs are globally unique. Prefix them with their product and feature ownership, for example:

- `conversation_action_continue`
- `conversation_statement_submit_error`
- `organization_admin_access_private`

Reuse a message only when the meaning and translation context are genuinely identical. Do not deduplicate unrelated English words merely because their spelling matches.

### 3. Replace temporary copy

Add the English source message and replace hardcoded platform copy with generated Paraglide message calls.

For server validation and state machines, return stable codes and parameters where practical, then translate at the presentation boundary. Do not make UI behavior depend on matching an English error string.

Preserve interpolation variables exactly. Use explicit singular/plural messages or Paraglide variants appropriate to every target language; never build translated sentences by concatenating fragments.

### 4. Translate every configured locale

For every changed English message, add a natural translation to every non-base locale from `project.inlang/settings.json`.

Requirements:

- preserve placeholders and their meaning;
- preserve product terminology consistently within a locale;
- use natural sentence structure rather than word-for-word English order;
- preserve intended capitalization, punctuation, and ellipses;
- keep accessibility labels concise and unambiguous;
- do not translate product names, identifiers, or user-authored content unless explicitly required.

Do not claim professional/native review. Flag wording that needs domain or native-speaker review.

### 5. Audit completeness

Compare every changed domain's base-locale keys with every supported locale. There must be no missing or extra message IDs and no placeholder mismatch.

Search the selected production scope again for user-facing hardcoded copy. Explain any intentional exceptions.

### 6. Verify

Run at minimum:

```sh
pnpm i18n:compile
pnpm check
pnpm test
```

Run focused lint/format checks for changed files and `git diff --check`. When a participant or other interactive surface changed, use `./dev-cli browser` to verify at least one non-English locale and confirm the document `lang` value. Never expose development auth state.

## Completion report

Report:

1. translated locales;
2. message domains changed;
3. user-facing surfaces audited;
4. checks run and their results;
5. intentional hardcoded exceptions;
6. organization-authored content that still needs a separate translation model.
