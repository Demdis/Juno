#!/bin/sh
set -eu
TOKEN_FILE="${TOKEN_FILE:-/token/HATCHET_CLIENT_TOKEN}"
TENANT_ID="${HATCHET_TENANT_ID:-707d0855-80ab-4e1f-a156-f1c4546cbf52}"

if [ ! -s "$TOKEN_FILE" ]; then
	output="$(./hatchet-admin token create --config /config --tenant-id "$TENANT_ID" --name juno-staging 2>&1 || true)"
	token="$(printf '%s' "$output" | tr -d '\r' | grep -o 'eyJ[A-Za-z0-9_-]*\.[A-Za-z0-9_-]*\.[A-Za-z0-9_-]*' | head -n 1)"
	if [ -z "$token" ]; then
		echo "$output" >&2
		echo "Failed to create a Hatchet client token" >&2
		exit 1
	fi
	umask 077
	printf '%s\n' "$token" > "$TOKEN_FILE"
	echo "Wrote Hatchet token"
fi

exec tail -f /dev/null
