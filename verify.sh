#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
server=(dist/noarch/opencode-server-*.noarch.rpm)
web=(dist/noarch/opencode-web-*.noarch.rpm)
for package in "${server[@]}" "${web[@]}"; do
  test "$(rpm -qp --qf '%{ARCH}' "$package")" = noarch
  rpm -K --nosignature "$package"
done
dnf -y --disable-repo="*" install "${server[@]}"
node-26 smoke.mjs
dnf -y --disable-repo="*" install "${web[@]}"
node-26 smoke.mjs --web
