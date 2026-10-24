#!/bin/sh
set -eu
cd /app
exec node docker/migrations/run.mjs "$@"
