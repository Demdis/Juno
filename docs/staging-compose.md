# Staging Docker Compose

This is a VPS-oriented staging stack that does **not** use Cloudflare Workers. The web app is
SvelteKit on Node (`JUNO_ADAPTER=node`), with Postgres, Hatchet Lite, and the Python analysis
worker on the same Compose network. Hosting (Caddy, nginx, TLS, a hostname) can be added later.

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

Then open `http://localhost:3000` (or your `ORIGIN`). Hatchet UI is `http://localhost:8888`.

Stop with:

```sh
docker compose -f compose.staging.yaml --env-file docker/staging.env down
```

## Coolify / VPS

Point Coolify at `compose.staging.yaml` and `docker/staging.env`. Keep **exactly one** `web` replica and
do not run Node through cluster mode or a multi-worker process manager. The process-local live-update
bus requires every live-query connection and invalidation request to reach that process; Postgres is
still authoritative across reconnects and restarts. Each web start applies pending Drizzle migrations,
then serves. `hatchet-token` writes a client token on first boot and then stays up so Coolify can treat
it as a normal service. The web container waits for that file, migrates, then serves.

1. Set `ORIGIN` and `BETTER_AUTH_URL` to the public URL Coolify assigns (`https://…`).
2. Set `JUNO_S3_ENDPOINT` / `JUNO_S3_BUCKET` / `JUNO_S3_ACCESS_KEY` / `JUNO_S3_SECRET_KEY` for R2.
3. Set `SERVER_URL` / `SERVER_AUTH_COOKIE_DOMAIN` if you expose the Hatchet UI.
4. Keep `DEV_ROUTES_ENABLED` empty.
5. Put Coolify’s proxy/TLS in front of port `3000`. Configure the proxy not to buffer streaming
   responses and give live-query connections a long idle timeout. For nginx, use
   `proxy_buffering off` and an appropriate `proxy_read_timeout` (for example, `1h`).

The Docker image explicitly builds with `JUNO_ADAPTER=node` and starts one `node build` process.
Cloudflare `pnpm build` and `wrangler deploy` remain available for unrelated compatibility work, but
the process-local live-update transport is not valid across Cloudflare isolates and must not be used
as the production deployment for live conversation/report updates.
