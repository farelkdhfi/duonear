#!/usr/bin/env bash
# Starts PayRecon and its fake Mayar server for the payment integration test.
# Usage: scripts/start-payrecon.sh <payrecon checkout> <env file to append to>
# It needs Go, psql and a running local Supabase, and never contacts Mayar.
set -euo pipefail

source_dir=$1
env_file=$2
server=postgres://postgres:postgres@127.0.0.1:54322
callback=http://127.0.0.1:3999/api/webhooks/payrecon
token=local-only-webhook-token-0123456789
work_dir=$(mktemp -d)

(cd "$source_dir" && go build -o "$work_dir/" ./cmd/...)
psql "$server/postgres" --quiet --command 'CREATE DATABASE payrecon_e2e'

export DATABASE_URL="$server/payrecon_e2e?sslmode=disable"
export MAYAR_BASE_URL=http://127.0.0.1:9090
export MAYAR_API_KEY=local-only
export MAYAR_WEBHOOK_TOKEN=$token
export CALLBACK_SIGNING_KEY=local-only-signing-key-0123456789abcdef

"$work_dir/payrecon" migrate
credentials=$("$work_dir/payrecon" create-client duonear "$callback")

WEBHOOK_URL="http://127.0.0.1:8080/webhooks/mayar?token=$token" nohup "$work_dir/fakemayar" > "$work_dir/fakemayar.log" 2>&1 &
nohup "$work_dir/payrecon" serve > "$work_dir/payrecon.log" 2>&1 &
curl --fail --silent --show-error --retry 30 --retry-delay 1 --retry-all-errors --output /dev/null http://127.0.0.1:8080/readyz

{
  echo "PAYRECON_TEST_URL=http://127.0.0.1:8080"
  echo "PAYRECON_TEST_LOG=$work_dir/payrecon.log"
  echo "PAYRECON_TEST_API_KEY=$(sed -n 's/^api_key: //p' <<< "$credentials")"
  echo "PAYRECON_TEST_SIGNING_SECRET=$(sed -n 's/^signing_secret: //p' <<< "$credentials")"
} >> "$env_file"
echo "PayRecon is ready. Logs: $work_dir"
