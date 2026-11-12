# Dev CLI workflows

Run `./dev-cli` from the repository root after [development setup](./development.md). The general
tooling is adapted from the Praktik app's CLI, with Juno's Better Auth, hydration, component fixtures,
unified logs, tracing, and Postgres contracts. Praktik-specific application commands are not part of
Juno's CLI. These tools support investigation; HTTP probes, JavaScript evaluation, and SQL do not
prove that a real user can complete a flow. Verify actual clicks, typing, navigation, and resulting
canonical state in the browser too.

```sh
./dev-cli --help
./dev-cli info
./dev-cli doctor
./dev-cli auth login --email admin@juno.test
./dev-cli browser open /__dev/users
./dev-cli browser set viewport 1280 720 2
./dev-cli browser snapshot -i
```

The demo login above requires the demo dataset. For internal data, select an existing local user
through `/__dev/users`. Use `./dev-cli <command> --help` for Juno options and
`./dev-cli browser --help` or `pnpm exec agent-browser skills get core --full` for the pinned native
browser surface. Browser commands include snapshots, clicks/fills, tabs, storage, downloads,
screenshots, recording, network inspection, accessibility, and performance tools; they are passed
through rather than reimplemented as Juno commands.

## Target and privacy

The web target resolves in order: `JUNO_URL`, the port in ignored `.dev/config.json`, then the local
development default on port 5173. Leading-slash browser navigation paths resolve against that
target. Do not point development login at a deployed service. `/__dev` routes require the explicit
local `DEV_ROUTES_ENABLED` flag and must stay disabled in deployments.

In an Amp orb, start the app with `amp orb services ensure`. Share the portal URL it returns, not
loopback addresses or direct orb host URLs. The CLI can continue using its locally discovered port;
portal links are for the reviewer to open.

`.dev.vars`, `.dev/auth.json`, `.dev/agent-browser-state.json`, native browser state exports, logs,
console captures, screenshots, recordings, and SQL results can contain credentials or private data.
Never print or share credential files. Review other outputs before sharing; redaction is not a
guarantee that arbitrary text is safe. Keep scratch output under ignored `.dev/`; in orbs, place only
intentional, reviewed screenshots/recordings/exports under `.amp/in/artifacts/`. Do not use SQL or
development shortcuts to bypass application authorization in deployed environments.

## Authentication and browser ownership

```sh
./dev-cli auth login --email admin@juno.test
# Alternative: choose exactly one selector.
./dev-cli auth login --user-id '<better-auth-user-id>'
./dev-cli auth status
./dev-cli auth clear
```

Login calls Juno's development login endpoint, verifies the genuine Better Auth session, and saves
one shared bootstrap identity in owner-only, atomically replaced auth/browser-state files. It revokes
the previously saved session first. `status` verifies live server state; it does not just inspect the
file. `clear` revokes the saved session and removes both files. Auth HTTP operations have a 10-second
timeout.

By default, browser commands select a stable `juno-…` worktree-scoped session. Give concurrent tasks
their own explicit native session and use the same name on every command:

```sh
./dev-cli browser --session avatar-review open /__dev/components
./dev-cli browser --session avatar-review set viewport 1280 720 2
./dev-cli browser --session avatar-review snapshot -i
./dev-cli browser --session avatar-review session info --json
./dev-cli browser --session avatar-review close
```

An explicit `--session` overrides the default worktree selection; it does **not** create a separate
CLI auth profile. A fresh browser opened through the wrapper imports the saved bootstrap auth when
available. An already-launched browser does not re-import it on each `open`: tabs, navigation history,
viewport, theme, local/session storage, and an active recording are left intact. Explicit `--state`
is honored instead; loading state can replace browser context state, so do not repeatedly replay it
to keep a live browser authenticated. Advanced native `--restore` persistence remains native-owned;
the wrapper does not guess its optional name or inject bootstrap auth for that navigation.

Login/clear clears storage and cookies and closes the **default** browser, not every named session.
Close task-owned sessions yourself, particularly before switching identities; a named session may
still hold old storage even after its shared server session is revoked. Never use `close --all` to
clean up another task's work. Avoid unnecessary close/reopen cycles when inspecting state.

### Readiness and time budgets

Successful wrapper navigation (`open`/`goto`/`navigate`, reload/back/forward, and relevant tab changes)
waits for DOM readiness, inspects the final document, and waits for
`html[data-hydrated="true"]` on recognized Juno app HTML. This prevents typing into SSR content before
hydration. It is not a promise that every async widget has finished; use a meaningful selector or
state check after interactions. JSON, external pages, and pages without the Juno app marker do not
receive a Juno hydration wait. Navigation embedded inside native `batch`, `eval`, or recording
arguments is not a wrapper navigation command; wait explicitly when needed.

| Environment variable                 | Wrapper default | Scope                                               |
| ------------------------------------ | --------------- | --------------------------------------------------- |
| `AGENT_BROWSER_DEFAULT_TIMEOUT`      | `25000` ms      | Native browser action timeout                       |
| `AGENT_BROWSER_IDLE_TIMEOUT_MS`      | `600000` ms     | Browser/daemon inactivity cleanup                   |
| `DEV_CLI_BROWSER_COMMAND_TIMEOUT_MS` | `90000` ms      | Whole wrapper invocation, including internal checks |

Values must be positive integer milliseconds, at most `2147483647`. The wrapper rejects native
`--idle-timeout` and zero: configure the idle environment consistently for the session instead.
These are wrapper defaults, not all native CLI defaults. Set session environment before launch;
do not assume changing it reconfigures an existing daemon.

On deadline, the wrapper terminates its CLI child and exits `124`; the browser retains idle cleanup.
Ctrl-C/termination also stops the child, not a deliberate browser-state reset. An action may already
have executed: inspect the **same session** and server state before retrying a mutation. Longer cold
compiles can justify a larger command budget, not blind retries or restarting the app.

## Recordings and screenshots

Open and inspect the page first. Set viewport with a trailing `2` for 2× screenshots, and keep the
scale on subsequent viewport changes. Recording starts on the current active page without a fresh
context or cold navigation unless a URL is explicitly supplied.

```sh
mkdir -p .dev/recordings .dev/screenshots
./dev-cli browser --session flow-review open /__dev/components
./dev-cli browser --session flow-review set viewport 1280 720 2
./dev-cli browser --session flow-review snapshot -i
./dev-cli browser --session flow-review record start .dev/recordings/flow.webm --cursor
# Perform actual interactions; take fresh snapshots when refs change.
./dev-cli browser --session flow-review screenshot .dev/screenshots/flow.png
./dev-cli browser --session flow-review record stop
./dev-cli browser --session flow-review close
```

Always stop recording before closing so it flushes to disk. Native recording supports WebM/MP4,
`--fps` (1–60, default 30), `--cursor`, and `--contact-sheet`; it requires ffmpeg with the relevant
encoders. Rehearse first and leave short, intentional pauses for a human reviewer. Screenshots show
static states; video should show timing, motion, hover, dragging, or interaction feedback.

**Known native limitation:** agent-browser **0.39.1** recordings at narrow widths **≤390 CSS px** can
be distorted. Use a recording viewport **≥500 CSS px** as a workaround and label it honestly; this
is not a fix or evidence of faithful phone-width video. Keep actual phone-width screenshots as
separate layout evidence. Inspect the produced video visually rather than trusting dimensions alone.

## Component playground

Use fixtures for isolated states; use the production-shaped route for authorization, persistence,
and full interactions. See [frontend conventions](./frontend-conventions.md) when adding or changing
components and [development setup](./development.md#component-playground) for fixture ownership.

### Quick proof workflow

The same `--scenario`, `--state`, `--section`, `--aspect`, `--theme`, `--width`, and `--height`
selection works for opening, screenshots, and video. Every catalog scenario declares a section;
the gallery's **Preview section** links open them without CLI knowledge. Sections use a fixed-size
surface, not a changing tight crop, leaving room for menus, validation, and scrolling. Screenshots
freeze CSS motion; recordings preserve it. Neither includes the gallery or unrelated fixture controls.

```sh
# Discover states/sections; no database fixture setup is needed.
./dev-cli components list
# Still proof of a reproducible initial state:
./dev-cli components screenshot --scenario voting-cards --state single-other --section card --aspect square
# Interactive proof, framed identically, with pointer + contact sheet included:
./dev-cli components record start --scenario voting-cards --state single-other --section card --aspect square --session card-review --output .dev/recordings/card.mp4
./dev-cli browser --session card-review snapshot -i
./dev-cli browser --session card-review find role radio click --name 'A large city' --human
# Screenshot of the CURRENT interacted state (no reload):
./dev-cli browser --session card-review screenshot "$PWD/.dev/screenshots/card-after.png"
./dev-cli components record stop --session card-review
./dev-cli browser --session card-review close
```

Stop before closing; the browser stays open after `record stop`. Without `--output`, recordings go
to `.dev/recordings/<scenario>-<state>.mp4`. Use the same named session throughout. Do not resize,
switch tabs, or navigate during a section recording if you want consistent section-only evidence.
The native narrow-video limitation [above](#recordings-and-screenshots) still applies; square is a
safe starting point. Inspect the actual PNG/video before claiming a visual fix works.

Use snapshots and visible state to check outcomes: a native click can report success for a disabled
control without activating it. For text input, click the textbox, `press Control+a`, `press Backspace`,
then `keyboard type 'text'`; `--human` is supported on clicks, not on every native input command.
Finish source edits before recording and take a fresh snapshot after hot reload, which can reset
fixture state. If a take resets unexpectedly, inspect it and record again rather than presenting it
as a successful interaction.

For a component change: find its renderer under `src/lib/dev/component-playground/scenarios/`,
follow the import to the real component, edit it, and rerun the same selection before and after.
Add a state to `catalog.ts` and handle it in the renderer when the existing states cannot demonstrate
the change. Wrap a new independently useful subtree in `PreviewSection` and declare its ID in
`sections`; use `center` for small standalone controls. Existing sections should be present in
every state. No custom screenshot script or database write is necessary. Fixtures prove rendering
and local interactions, not backend persistence or authorization.

```sh
./dev-cli components list
./dev-cli components list --category Forms --json
./dev-cli components open --scenario avatar-upload --state empty --session avatar-review
./dev-cli components open --scenario avatar-upload --state existing --section avatar --theme dark --session avatar-review
./dev-cli components open --scenario butterfly --state flapping --presentation --session motion-review
```

`list` reads the offline catalog, including exact group names, states, and declared sections. `open`
uses the wrapper's interactive browser (`--session` optional) and waits for the fixture's font/image
readiness marker in addition to app hydration. Omit the scenario to open the gallery;
for a selected scenario, omitted state means its first declared state. Defaults are `--aspect desktop`
and `--theme light`. Presets are `phone` (390×844), `square` (640×640), and `desktop` (1024×768).
`--width`/`--height` override canvas dimensions independently (100–4096 CSS px). Section/presentation
`open` and `record start` automatically match the browser viewport to the canvas at 2× scale;
ordinary gallery mode retains the current viewport.

- Ordinary gallery mode includes navigation, labels, and fixture controls.
- `--presentation` / `presentation=1` hides gallery chrome **without freezing motion**. Use it for
  live interaction and video.
- `--section` / `section=<declared-id>` isolates a catalog-declared component subtree, not an
  arbitrary CSS selector. It implies presentation on the page and removes surrounding fixture UI.
- `capture=1` hides chrome and disables CSS animation/transitions, hides the caret, and makes scrolling
  immediate inside the canvas. Use it for deterministic stills, not motion evidence. If combined with
  presentation, capture behavior wins.
- `--theme light|dark` / `theme=light|dark` controls the preview, including portalled UI; browser media
  preference alone is not the playground's explicit theme selection.

The corresponding URL can be opened through `browser` too (quote its query string):

```sh
./dev-cli browser --session avatar-review open '/__dev/components?scenario=avatar-upload&state=empty&aspect=phone&theme=dark&section=avatar'
```

### Deterministic and batch captures

```sh
./dev-cli components capture --scenario avatar-upload --state disabled --aspect phone --theme dark
./dev-cli components capture --scenario avatar-upload --state existing --section avatar --output .dev/screenshots/avatar.png
./dev-cli components capture --category Forms --aspect square
./dev-cli components capture --all --theme dark
# Backward-compatible alias:
./dev-cli components screenshot --scenario button --state default
```

Choose exactly one of `--scenario`, `--category`, or `--all`. A single scenario captures one state
(first by default); category/all captures every declared state. `--state`, `--section`, and custom
`--output` require a single scenario. Group names are exact and case-sensitive; quote names containing
spaces. Batches cover the selected theme/aspect, not every combination automatically.

Captures launch and close independent Playwright Chromium, never the task-owned agent-browser.
They use 2× scale, a 90-second navigation timeout, and 30-second default waits. They wait for
`[data-dev-scenario-ready="true"]` (render tick, fonts, images, and paint frames), then screenshot the
canvas or selected section. Optional `--wait` adds 0–30000 ms (default 0); it does not replace
readiness. The browser timeout environment above does not configure this separate path.

Default PNG names under `.dev/screenshots/` include scenario, state, aspect, theme, and supplied size/
section suffixes; repeated identical captures overwrite those names. `--output` must end in `.png`.
Batch capture continues after individual failures and reports failure overall; inspect the reported
failures rather than treating partial files as a successful batch.

## Configuration and health

```sh
./dev-cli info
./dev-cli doctor --json
./dev-cli doctor --no-render
```

`info` reports the repository path, configured server origin, default browser session, and whether
saved state files exist, never their contents. It does not prove auth or service health.

`doctor` checks HTTP, browser installation/session resolution, independent Chromium rendering and
hydration of `/auth/sign-in`, live saved auth, unified log readability, and read-only local Postgres
`SELECT 1` for both databases. It has a 45-second cold-compile HTTP/render budget, requires no Hatchet,
does not restart services, and does not probe remote databases. Missing auth is a warning; failed
checks cause a nonzero exit. `--no-render` skips rendering. Inspect logs before restarting anything;
a passing doctor is a health check, not end-to-end feature proof.

`auth login`, `auth status`, and `doctor` verify sessions through the development-only
`GET /__dev/auth/session`, and `auth clear` revokes through the app's own `POST /auth/sign-out`. Both
resolve cookies with server-side `auth.api` calls, as Juno's sign-in pages do, so they work on loopback
even though orbs set `BETTER_AUTH_URL` to the portal origin. Better Auth's own `/api/auth/*` HTTP
routes (OAuth, email links) match only that exact origin and protocol; under the Vite dev server they
are not reachable through loopback or the portal's HTTPS proxy, so do not use them for CLI checks.

## Legacy one-shot diagnostics

These commands remain available for short investigations. They create and close **independent**
Playwright browsers, never attach to or close agent-browser, and use saved CLI cookies rather than a
named session's live tabs/storage. Prefer `browser` for ongoing interaction.

```sh
./dev-cli screenshot --path /auth/sign-in --full --output .dev/screenshots/sign-in.png
./dev-cli screenshot --list
./dev-cli console --path /auth/sign-in --duration 5 --level error --output .dev/sign-in-console.ndjson
./dev-cli interact --path /auth/sign-in --type 'input[name="email"]:participant@juno.test' --screenshot --console
```

Use a canonical route via `--path` or same-origin `--url`, not both. Redirects are refused; these
commands are not a substitute for testing redirect flows in the native browser. They wait for HTML
hydration, use 1280×720 at 2× by default, and accept `--timeout` in milliseconds (default 45000,
range 1–120000).

- `screenshot`: `--width`/`--height` (1–8192), `--full` (alias `--fullPage`), `--selector`, `--output`,
  and optional `--wait` (0–60000 ms, default 0). Default output is a unique `.dev/screenshots/*.png`;
  `--list` lists saved images without a browser.
- `console`: `--duration` seconds (0–300, default 5), exact `--level` (`all`, `log`, `info`, `debug`,
  `warn`, `error`, `trace`), `--append`, `--output`, and optional explicit JavaScript `--action`.
  Captures from navigation onward, then observes for the duration after hydration/action. NDJSON
  defaults to `.dev/console.log`, bounded to 1 MiB per capture and 16384 characters per entry.
- `interact`: performs `--click <CSS-selector>`, then `--type 'selector:text'` (split on the **first**
  colon), then explicit JavaScript `--action`, if supplied. `--wait` observes afterward (default 1000,
  range 0–60000 ms). `--screenshot` enables `--output`; `--console` saves `.dev/console.log`. Do not put
  colons in the fill selector or secrets in command arguments. Actions can mutate real local data;
  JavaScript is never implicitly evaluated.

Console files and screenshots are private until reviewed. One-shot diagnostic errors omit raw
details for privacy; use unified logs to investigate without dumping credential state.

### HTTP route probes

```sh
./dev-cli test-route /auth/sign-in
./dev-cli test-route /auth/sign-in --show-response --max-response 1024
```

`test-route <route-or-same-origin-URL>` sends one real HTTP request with applicable saved auth
cookies. `--method` defaults to `GET`; `--data` sends an unchanged body with JSON content type.
GET/HEAD cannot have a body. Mutating methods can change data: there are **no automatic retries** and
redirects are not followed. After a timeout or ambiguous failure, inspect canonical state before
resubmitting. Do not treat a probe as a dry run.

It prints status, not response bodies unless `--show-response` is explicit. `--max-response` bounds
printed bytes (default 4096, range 1–65536); `--timeout` uses the one-shot budget above. Optional
`--screenshot` is allowed only for GET HTML and issues a **separate browser GET**; mutations are never
replayed to obtain an image. A failed/non-2xx status makes the command fail. This tests HTTP behavior,
not browser form behavior, remote-function interactions, or keyboard accessibility.

## Logs, marks, discovery, and traces

Unified events are read from ignored, worktree-local `.dev/logs.ndjson`; see [logging.md](./logging.md)
for instrumentation. Mark immediately before reproducing an issue through actual browser actions:

```sh
./dev-cli logs mark
# Reproduce in the browser.
./dev-cli logs --since mark --expand
./dev-cli logs mark --show
./dev-cli logs --since 15m --source client --level warn
./dev-cli logs --route /auth --json
./dev-cli logs --since mark --follow
```

Marks save a single timestamp in `.dev/log-mark.json`, not a log deletion or browser reset. Each new
mark replaces it. `--since` and `--until` are inclusive and accept `mark`, ISO timestamps, or relative
durations (`ms`, `s`, `m`, `h`, `d`); relative bounds are resolved once at invocation, including follow.

Filters combine: `--source`, `--service`, `--request`, `--user`, `--organization` (ID or slug), and
`--event` are exact; `--route` is a substring; `--level` is minimum severity (`trace` through `fatal`).
`--grep` is a case-insensitive regex over **redacted JSON**. `--field dot.path=value` compares an exact
value (JSON types supported, otherwise a string); `--has dot.path` requires existence, including null.
Repeat `--field`/`--has` for AND conditions.

```sh
./dev-cli logs --list fields --since 15m
./dev-cli logs --list events
./dev-cli logs --list sources
./dev-cli logs --values requestId --source server --json
./dev-cli logs --field status=500 --has localTrace.spans --expand
./dev-cli logs --grep 'hydration|error' --limit 50
./dev-cli trace '<request-id-from-logs>' --json
```

Discovery supports `--list fields|events|sources|levels|services` or `--values <dot.path>`, after the
same filters; it counts values/types rather than displaying full records. `--limit` (default 100,
range 1–10000) caps discovery rows or the latest matching snapshot entries. `--follow` (`-f`) emits
that initial tail and then all appended matches until Ctrl-C, tolerating file replacement/truncation;
the limit does not cap the live stream. Discovery cannot combine with follow. `--json` emits NDJSON;
`--expand` pretty-prints full redacted records.

`trace <request-id>` reads matching events from the **current local log**, orders recorded timestamps,
and displays available measured local spans. It is separate from native `browser trace start/stop`
(Chrome DevTools tracing). A request may have rotated out. Event `durationMs` is evlog duration;
`localTrace.durationMs` measures the local request scope. Event timestamps are not inferred start
times. Instrumentation is **partial**: only existing `traced()` scopes are measured, not every SQL
query. Span `startMs` is measured from the local request scope start; `id`/`parentId` describe nesting
within each `eventIndex`. Nested/overlapping durations must not be summed. Missing time is not assumed
to be DB time; no child-exclusive or uncovered timings are inferred. Older logs may have no local
spans, and invalid envelopes/spans are omitted and counted.

Log reading redacts credential-like keys and protected locator paths before filtering/discovery too.
Free text can still contain private content; never log secrets or raw bodies, and review exports.

## SQL inspection and exports

```sh
./dev-cli sql 'select slug, status from conversation limit 10'
./dev-cli sql --db control --json 'select count(*) from "user"'
./dev-cli sql --format csv --output .dev/exports/conversations.csv --max-rows 100 'select slug, status from conversation limit 100'
./dev-cli sql --file .dev/inspection.sql --format json --output .dev/exports/inspection.json
printf 'select count(*) from conversation' | ./dev-cli sql
```

`--db organization` is the default; `control` is the other database. Local is the default target
(`--local` explicit); it uses database URL environment overrides, then `.dev.vars`, then Compose
defaults. This path is **read-write**, executes SQL unchanged, and is not a replacement for authorized
repository operations. Confirm your configured target before writing. With no statement/file/stdin
and an interactive TTY, local opens a semicolon-terminated REPL.

Formats are `table` (default), `json` (`--json` shorthand), and `csv`. `--output` (`-o`) writes a
repository-relative or absolute file, creates parent directories, and reports the row count on stderr.
`--file` (`-f`) and a positional query are mutually exclusive. Output files are created owner-only but
may contain private rows; select only needed columns and review before sharing.

**`--max-rows` is an output bound, not a query bound.** Default 1000, positive safe integers only. It
slices the already-returned rows for terminal/file serialization, reports truncation, and does not
add `LIMIT`, reduce query execution/memory costs, or restrict writes. Put `LIMIT`/appropriate predicates
in SQL when a database-side bound is required; raise the output bound explicitly for a larger export.

The existing `--staging` target uses SSH and read-only Postgres with a 15-second statement timeout;
there is no production target. It supports the same statement/file/stdin export options, or attaches
to native `psql` with a TTY and no query. Host selection is `--ssh-host`, `JUNO_STAGING_SSH_HOST`,
ignored `.env.staging` configuration, then the built-in default; obtain operator access details from
private records, not this public guide. `--local` and `--staging` are mutually exclusive.
`--install-readonly-role` requires staging and is an **explicit administrative write** to create or
refresh the role, not a read-only diagnostic; use only with separate operator authorization. Never
publish connection strings, passwords, private host inventories, or raw data exports.
