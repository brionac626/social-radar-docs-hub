#!/usr/bin/env bash
# CI only. Uses an isolated project and temporarily stops its test DB.
set -euo pipefail
test "${CI:-}" = true
export COMPOSE_PROJECT_NAME=radar-integration
export COMPOSE_PROFILES=product
trap 'docker compose down' EXIT
docker compose up -d --build
get() { curl -fsS --retry 24 --retry-delay 2 --retry-all-errors "http://127.0.0.1:3000/api/v1/$1"; }
get health | grep -q '"ready":true'
get topics | grep -q 通勤
docker compose exec -T db psql -U postgres radar -Atc "select count(*) from monitor_targets where not enabled" | grep -x 6
docker compose exec -T backend radar targets list > /tmp/radar-boards.jsonl
test "$(wc -l < /tmp/radar-boards.jsonl)" -eq 6
docker compose exec -T backend radar stats --source ptt
docker compose exec -T backend radar retention cleanup --dry-run
docker compose stop db
test "$(curl -sS -o /tmp/health-error.json -w '%{http_code}' http://127.0.0.1:3000/api/v1/health)" = 503
grep DATABASE_UNAVAILABLE /tmp/health-error.json
docker compose start db
get health | grep -q '"ready":true'
