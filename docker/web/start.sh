#!/bin/sh
set -eu

wait_for() {
	message="$1"
	shift
	i=0
	until "$@"; do
		i=$((i + 1))
		if [ "$i" -ge 30 ]; then
			echo "$message" >&2
			exit 1
		fi
		sleep 2
	done
}

wait_for "control database migrate timed out" \
	pnpm exec drizzle-kit migrate --config drizzle.control.config.ts
wait_for "organization database migrate timed out" \
	pnpm exec drizzle-kit migrate --config drizzle.organization.config.ts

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
