#!/bin/sh
set -eu

# Production deploys run /migrate.sh once before starting candidates.
# Legacy staging can explicitly opt in until it adopts the deploy controller.
if [ "${JUNO_MIGRATE_ON_START:-0}" = 1 ]; then
	/migrate.sh
fi

i=0
until [ -s /run/hatchet/HATCHET_CLIENT_TOKEN ]; do
	i=$((i + 1))
	if [ "$i" -ge 30 ]; then
		echo "Hatchet token file was not ready" >&2
		exit 1
	fi
	sleep 2
done
HATCHET_CLIENT_TOKEN="$(tr -d '\n' < /run/hatchet/HATCHET_CLIENT_TOKEN)"
export HATCHET_CLIENT_TOKEN

exec node build
