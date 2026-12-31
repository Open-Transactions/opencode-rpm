#!/usr/bin/env bash
# Refresh the inputs without publishing anything.
set -euo pipefail
cd "$(dirname "$0")"
repo=anomalyco/opencode
tag=${1:-$(gh release view -R "$repo" --json tagName --jq .tagName)}
[[ $tag =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]]
commit=$(gh api "repos/$repo/commits/$tag" --jq .sha)
digest=$(gh release view "$tag" -R "$repo" --json assets --jq '.assets[] | select(.name == "opencode-linux-x64.tar.gz") | .digest')
[[ $digest =~ ^sha256:[a-f0-9]{64}$ ]]
version=${tag#v}
effect=$(npm view "@opencode/server@$version" dependencies.effect)
platform=$(npm view "@opencode/server@$version" dependencies.@effect/platform-node)
shared=$(npm view "@opencode/server@$version" dependencies.@effect/platform-node-shared)
test -n "$effect" && test -n "$platform" && test -n "$shared" || exit 1
npm pkg set "dependencies.@opencode/server=$version" "dependencies.effect=$effect" \
  "dependencies.@effect/platform-node=$platform" "overrides.@effect/platform-node-shared=$shared" \
  "upstream.commit=$commit" "upstream.sha256=${digest#sha256:}"
npm install --package-lock-only --ignore-scripts --force --no-fund --no-audit
npm audit --omit=optional --audit-level=high
