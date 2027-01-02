#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
out=${1:?Provide an empty output directory}
mkdir -p "$out"
test -z "$(ls -A "$out")"
stage=$(mktemp -d "$HOME/oc-stage.XXXXXXXX")
trap 'rm -rf "$stage"' EXIT
mkdir -p "$stage/src" "$stage/cli/services"
cp -R LICENSE package*.json opencode.spec opencode.sysusers opencode-server@.service opencode-server *.mjs checks build.sh verify.sh "$stage/src/"
commit=$(node -p 'require("./package.json").upstream.commit')
for file in services/web-ui.ts app-assets.ts app-archive.ts version.ts; do
  curl -fsSL --retry 3 -o "$stage/cli/$file" "https://raw.githubusercontent.com/anomalyco/opencode/$commit/packages/cli/src/$file"
done
bun build "$stage/cli/services/web-ui.ts" --target=node --packages=external \
  --external=virtual:opencode-app-assets --outfile="$stage/src/web-ui.mjs"
docker run --rm -v "$stage/src:/input:ro" -v "$(cd "$out" && pwd):/out" fedora:45 bash -euc '
  dnf -y --setopt=install_weak_deps=False install systemd systemd-rpm-macros rpm-build nodejs26 nodejs26-npm ripgrep git file tar /usr/bin/curl
  cp -R /input /build
  cd /build
  ./build.sh
  ./verify.sh
  systemd-analyze verify opencode-server@.service
  cp dist/noarch/*.rpm /out/
  cd /out
  sha256sum *.rpm > SHA256SUMS.txt
'
