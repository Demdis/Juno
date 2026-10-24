# Publishing and deployment

Application images are built here; production infrastructure and deployment live in the separate
`juno-deployment` repository. Production runs on the Netcup VPS through Cloudflare Tunnel and internal
Caddy. The former Larissa/Coolify production resource stays stopped for recovery.

## Publish selected components

```sh
./publish
./publish --component web --version 0.1.25
./publish --component worker --version 0.1.26
./publish --component both --version 0.2.0
```

The script asks for web, worker or both and an immutable semantic version. It runs the relevant
checks, builds locally for `linux/amd64`, pushes the selected GHCR packages and verifies their digest.
Independent components may use different versions. Publishing does not deploy. The checkout must be
clean, and existing version tags cannot be overwritten.

See [publishing.md](publishing.md) for image provenance, migration policy and prerequisites, and
[web-instance-overlap.md](web-instance-overlap.md) for live-query and browser compatibility constraints.

## Deploy a published version

In the separate `juno-deployment` checkout, run `./deploy`. Choose component, published version and
normal or maintenance mode. Its `PRODUCTION.md` describes candidate readiness, Caddy cutover, worker
drain, migration ordering, failure handling and repair. `./deploy status` reads the active release.

Normal compatible web updates use alternating instances. Breaking migrations/contracts require
maintenance. The first release after the migrated `0.1.24` must use maintenance because the old image
lacks the shared live-update transport. Database rollback is manual. Scheduled encrypted pgBackRest
backups and continuous WAL archiving are configured in the infrastructure repository.

## Legacy staging

Staging remains on Coolify at https://staging.juno.demdis.sk using its existing resource
`tk0o00scwokcc44o0sccokcg` and `juno-staging` R2 bucket. The old release commands remain available for
staging while its deployment path is separate:

```sh
./deploy.py deploy-version 0.1.25 --env staging
./deploy.py verify-version 0.1.25
```

The legacy staging workflow expects matching web and worker versions. Its Compose definition opts
into startup migrations explicitly; standalone production runs the locked migration command once
before starting candidates. Do not run `promote` or use `--env production`: those old production
commands are now blocked so the stopped Larissa installation cannot accidentally resume writing.
