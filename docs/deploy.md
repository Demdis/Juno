# Publishing and deployment

Application images are built here; production infrastructure and deployment live in the separate
`juno-deployment` repository. This public guide describes the release interface; it intentionally
omits server addresses, operator identities, provider/customer identifiers and live resource IDs.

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
maintenance. Introducing the shared live-update transport into an older installation also requires
maintenance; the controller checks that state. Database rollback is manual. Backup and recovery
procedures, the current deployed version and the first-release procedure belong in the infrastructure
repository rather than this public source guide.

## Legacy staging

The reusable staging Compose stack and legacy Coolify staging commands remain available while
operators maintain that separate environment. Live endpoints, resource IDs and credentials belong in
operator configuration:

```sh
./deploy.py deploy-version 0.1.25 --env staging
./deploy.py verify-version 0.1.25
```

The legacy staging workflow expects matching web and worker versions. Its Compose definition opts
into startup migrations explicitly; standalone production runs the locked migration command once
before starting candidates. Do not run `promote` or use `--env production`: those old production
commands are blocked so a retired production installation cannot accidentally resume writing.

## Documentation ownership

Keep build requirements, migration source/review, image metadata and application compatibility in
this repository. Keep SSH access, host inventories, deployed versions, environment provisioning,
proxy/tunnel routing, backup retention, incident response and recovery in `juno-deployment`.
Never copy resolved runtime environments, access/recovery records, database data, tokens or private
keys into public docs, examples, issues or image build contexts. Redact operational evidence before
sharing it; example credentials are not production configuration.
