#!/bin/sh
set -eu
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
exec uv run --no-sync python -m analysis_worker
