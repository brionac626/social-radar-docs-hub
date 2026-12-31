#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
test "$(gh api user --jq .login)" = brionac626
for path in . ../social-radar-backend ../social-radar-frontend; do
  repo="brionac626/$(basename "$(realpath "$path")")"
  test "$(git -C "$path" remote get-url origin)" = "https://github.com/$repo.git"
  test "$(gh api "repos/$repo" --jq .visibility)" = public
  git -C "$path" push -u origin main
done
node scripts/github.mjs --seed
npm run sync -- --github
