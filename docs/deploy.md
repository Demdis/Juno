# Staging and production releases

Ship Juno to Coolify by publishing immutable GHCR images, pointing staging at the new tag, and then
promoting that exact tag to production. Coolify does not build the app.

| Environment | URL                            | Coolify application                            | R2 bucket         |
| ----------- | ------------------------------ | ---------------------------------------------- | ----------------- |
| staging     | https://staging.juno.demdis.sk | `Juno` (`tk0o00scwokcc44o0sccokcg`)            | `juno-staging`    |
| production  | https://juno.demdis.sk         | `Juno Production` (`xc88sks088gww0k0wg0wggkg`) | `juno-production` |

Both applications use `compose.staging.yaml`, run on `larrisa`, and have isolated Postgres, Hatchet,
volumes, secrets, and R2 credentials. Production sets `SENTRY_ENVIRONMENT=production`.

## Prerequisites

- Clean `main` checkout (`git status` empty)
- Docker running
- `gh` logged in with `repo` and `write:packages`
- One publisher at a time

```sh
gh auth status --hostname github.com
```

## Publish a version

Never reuse a tag. Current staging is `0.1.0`, so the next release is `0.1.1`:

```sh
./deploy.py publish-version 0.1.1
```

That command:

1. Refuses a dirty checkout and an existing tag
2. Runs `pnpm i18n:compile`, `pnpm check`, `pnpm test`, and the analysis-worker lint
3. Builds linux/amd64 images
4. Pushes private packages and checks their digests

Images:

- `ghcr.io/demdis/juno-web:0.1.1`
- `ghcr.io/demdis/juno-analysis-worker:0.1.1`

Optional, for readable Sentry stack traces:

```sh
export SENTRY_AUTH_TOKEN=...
./deploy.py publish-version 0.1.1
```

Source maps are uploaded when that token is set, then deleted from the runtime image.

## Deploy on Coolify

Secrets such as `RESEND_API_KEY`, `AUTH_EMAIL_FROM`, `AZURE_TRANSLATOR_KEY` and `AZURE_TRANSLATOR_REGION` (statement translation), `GOOGLE_GENERATIVE_AI_API_KEY` (AI summaries), `OPENROUTER_API_KEY`, and `TYPESAFE_API_KEY` (AI moderation) are runtime env on the container; `compose.staging.yaml` must list each one for it to reach `web`. They are not in the image. Changing them only requires a Coolify restart/redeploy, not a new version.

### One-time API setup

Coolify manages this Git-backed Docker Compose resource as an application and exposes supported API
endpoints for
[updating application environment variables](https://coolify.io/docs/api-reference/api/applications/update-env-by-application-uuid)
and [restarting an application](https://coolify.io/docs/api-reference/api/applications/restart-application-by-uuid).
Follow its [API authorization guide](https://coolify.io/docs/api-reference/authorization): enable API
access in **Settings → Advanced**, then create a team-scoped token in
**Security → API Tokens** with `write` and `deploy` permissions (or full access on older Coolify
versions that do not expose those scopes separately). Store it outside the repository:

```sh
mkdir -p ~/.config/juno
chmod 700 ~/.config/juno
read -rs COOLIFY_TOKEN
printf '%s' "$COOLIFY_TOKEN" > ~/.config/juno/coolify-token
unset COOLIFY_TOKEN
chmod 600 ~/.config/juno/coolify-token
```

The deploy script also accepts `COOLIFY_API_TOKEN` or `COOLIFY_API_TOKEN_FILE`. Override
`COOLIFY_API_URL`, `JUNO_<ENV>_COOLIFY_APPLICATION_UUID`, `JUNO_<ENV>_URL`, or `JUNO_<ENV>_SSH_HOST`
(`<ENV>` is `STAGING` or `PRODUCTION`) only when the Coolify installation or resource changes. Never commit or print the token.

### Automated release and deployment

Publish both immutable images, update `JUNO_IMAGE_TAG` through the Coolify API, redeploy with image
pulling enabled, wait for both containers, and run the public/development-route smoke checks:

```sh
./deploy.py release-version 0.1.1
```

Deploy an already-published version without rebuilding it:

```sh
./deploy.py deploy-version 0.1.1
```

These replace the manual steps of changing `JUNO_IMAGE_TAG` and clicking **Redeploy**. The script
also sets Coolify's watch path to the reserved `.coolify-manual-deploy` sentinel. Ordinary pushes to
`main` therefore do not redeploy the same immutable image or restart the Compose databases; releases
happen only through this command. Do not add that sentinel file to the repository.

The Coolify application remains the deployment authority; the script does not edit its database or
run Compose behind its back. Postgres volumes are left alone and the service must keep exactly one
`web` replica.

Confirm:

- `web` logs `Listening on http://0.0.0.0:3000`
- worker logs `Python analysis worker listening`
- https://staging.juno.demdis.sk/ loads
- `/__dev/users` returns 404

### Promote to production

Production only receives a tag that staging is already running:

```sh
./deploy.py promote 0.1.1
```

`promote` refuses unless both staging containers run that tag and the staging smoke checks pass, then
updates `JUNO_IMAGE_TAG` on the production application, waits for its containers, and runs the same
smoke checks against https://juno.demdis.sk. `./deploy.py deploy-version 0.1.1 --env production`
skips the staging gate; use it only for production rollbacks to an earlier tag.

### Known gaps

- Staging and production share the `larrisa` host (about 1 GB RAM per stack). Heavy staging work can
  slow production; move production to its own server before real traffic grows.
- Production Postgres has no scheduled backups yet. Configure them before relying on production data.
- `./dev-cli sql --staging` only targets staging (Coolify resource `juno`); there is no production
  SQL shortcut on purpose.

## Recovery

```sh
./deploy.py verify-version 0.1.1
./deploy.py deploy-version 0.1.1                 # retry deployment of published images
./deploy.py publish-version 0.1.1 --skip-worker   # only the missing web image
./deploy.py publish-version 0.1.1 --skip-web      # only the missing worker image
```

`--skip-checks` is only for a known-good checkout after checks already passed. If a tag already exists, choose a new version; do not overwrite.
