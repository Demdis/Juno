# Staging releases

Ship Juno to Coolify by publishing immutable GHCR images, then pointing staging at the new tag. Coolify does not build the app.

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

Secrets such as `RESEND_API_KEY` and `AUTH_EMAIL_FROM` are runtime env on the container. They are not in the image. Changing them only requires a Coolify restart/redeploy, not a new version.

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
`COOLIFY_API_URL`, `COOLIFY_APPLICATION_UUID`, or `JUNO_STAGING_SSH_HOST` only when the Coolify
installation or staging resource changes. Never commit or print the token.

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

## Recovery

```sh
./deploy.py verify-version 0.1.1
./deploy.py deploy-version 0.1.1                 # retry deployment of published images
./deploy.py publish-version 0.1.1 --skip-worker   # only the missing web image
./deploy.py publish-version 0.1.1 --skip-web      # only the missing worker image
```

`--skip-checks` is only for a known-good checkout after checks already passed. If a tag already exists, choose a new version; do not overwrite.
