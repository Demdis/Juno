#!/bin/sh
set -eu
cd /app
pnpm exec drizzle-kit migrate --config drizzle.control.config.ts
pnpm exec drizzle-kit migrate --config drizzle.organization.config.ts
