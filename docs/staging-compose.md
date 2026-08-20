# Staging Docker Compose

This is a VPS-oriented staging stack that does **not** use Cloudflare Workers. The web app is
SvelteKit on Node (`JUNO_ADAPTER=node`), with Postgres, Hatchet Lite, and the Python analysis
worker on the same Compose network. The web and Hatchet ports are exposed only to that network;
a reverse proxy such as Coolify's Traefik, Caddy, or nginx provides public access and TLS.

Local `compose.yaml` is unchanged: it still only runs Postgres and Hatchet for `pnpm dev`.

## Services

| Service           | Role                                                          |
| ----------------- | ------------------------------------------------------------- |
| `postgres`        | `juno_control`, `juno_organization`, `juno_hatchet`           |
| `hatchet`         | Workflow UI on `:8888`, gRPC on `hatchet:7077`                |
| `hatchet-token`   | One-shot client token into a shared volume                    |
| `web`             | Node SvelteKit on `:3000`; applies Drizzle migrations on boot |
| `analysis-worker` | Themis clustering; notifies `http://web:3000`                 |

Hyperdrive is Cloudflare-only. Compose talks to Postgres with `CONTROL_DATABASE_URL` /
`ORGANIZATION_DATABASE_URL`. Avatars and logos use **Cloudflare R2** over the S3 API (`JUNO_S3_*`).
Create the bucket and an R2 access key in the Cloudflare dashboard; Workers still bind R2 natively.

## First run (on a machine with Docker)

```sh
cp docker/staging.env.example docker/staging.env
# edit secrets, ORIGIN, BETTER_AUTH_URL, POSTGRES_PASSWORD
docker compose -f compose.staging.yaml --env-file docker/staging.env up -d --build
```

The services remain private on the Compose network by default. Assign the web service a reverse-proxy domain targeting container port `3000`. Assign Hatchet a separate protected domain targeting container port `8888` only when its UI is needed.

Stop with:

```sh
docker compose -f compose.staging.yaml --env-file docker/staging.env down
```

## Publishing release images

Juno publishes two immutable, semantic-versioned GHCR images from a clean local checkout:

```sh
./deploy.py publish-version 0.1.0
```

The command follows the same local-release model as Praktik: it verifies `gh` and Docker authentication, refuses to overwrite an existing version tag, runs the release checks, builds Linux/amd64 images, pushes them, and confirms that both resulting packages are private and visible in GHCR:

- `ghcr.io/demdis/juno-web:<version>`
- `ghcr.io/demdis/juno-analysis-worker:<version>`

Authenticate `gh` with `repo` and `write:packages` access before the first release. Set `SENTRY_AUTH_TOKEN` to upload web source maps during the build; the runtime image never retains source maps. Override `BUILD_PLATFORM`, `JUNO_WEB_IMAGE`, or `JUNO_ANALYSIS_WORKER_IMAGE` only when intentionally publishing elsewhere. Run only one publisher at a time. Use `--skip-web`, `--skip-worker`, or `--skip-checks` only for recovery from a known partial release, and use `./deploy.py verify-version <version>` to recheck an already-pushed release without moving its tags.

Staging Compose pulls those images. Set `JUNO_IMAGE_TAG` to the published version (currently `0.1.0`). The Coolify host must already be logged in to `ghcr.io` as root so it can pull the private packages. After publishing a new version, bump `JUNO_IMAGE_TAG` and redeploy; do not rebuild the app on the VPS.

## Coolify / VPS

Point Coolify at `compose.staging.yaml` and configure the values from `docker/staging.env.example` in Coolify's environment-variable UI. Keep **exactly one** `web` replica and
do not run Node through cluster mode or a multi-worker process manager. The process-local live-update
bus requires every live-query connection and invalidation request to reach that process; Postgres is
still authoritative across reconnects and restarts. Each web start applies pending Drizzle migrations,
then serves. `hatchet-token` writes a client token on first boot and then stays up so Coolify can treat
it as a normal service. The web container waits for that file, migrates, then serves.

1. Set `ORIGIN` and `BETTER_AUTH_URL` to the public URL Coolify assigns (`https://…`).
2. Set `JUNO_IMAGE_TAG` to the published GHCR version, for example `0.1.0`.
3. Set `JUNO_S3_ENDPOINT` / `JUNO_S3_BUCKET` / `JUNO_S3_ACCESS_KEY` / `JUNO_S3_SECRET_KEY` for R2.
4. Set `SERVER_URL` / `SERVER_AUTH_COOKIE_DOMAIN` if you expose the Hatchet UI.
5. Keep `DEV_ROUTES_ENABLED` empty.
6. Assign the web service a Coolify domain targeting container port `3000`; do not publish that port directly on the host. Configure the proxy not to buffer streaming
   responses and give live-query connections a long idle timeout. For nginx, use
   `proxy_buffering off` and an appropriate `proxy_read_timeout` (for example, `1h`).

The Docker image explicitly builds with `JUNO_ADAPTER=node` and starts one `node build` process.
Cloudflare `pnpm build` and `wrangler deploy` remain available for unrelated compatibility work, but
the process-local live-update transport is not valid across Cloudflare isolates and must not be used
as the production deployment for live conversation/report updates.
