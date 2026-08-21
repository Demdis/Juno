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

For a new image:

1. Set `JUNO_IMAGE_TAG=0.1.1` (runtime variable).
2. Redeploy. Coolify must **pull** those two tags, not build Dockerfiles.
3. Leave Postgres volumes alone. Keep exactly one `web` replica.

Confirm:

- `web` logs `Listening on http://0.0.0.0:3000`
- worker logs `Python analysis worker listening`
- https://staging.juno.demdis.sk/ loads
- `/__dev/users` returns 404

## Recovery

```sh
./deploy.py verify-version 0.1.1
./deploy.py publish-version 0.1.1 --skip-worker   # only the missing web image
./deploy.py publish-version 0.1.1 --skip-web      # only the missing worker image
```

`--skip-checks` is only for a known-good checkout after checks already passed. If a tag already exists, choose a new version; do not overwrite.
