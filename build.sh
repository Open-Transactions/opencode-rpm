#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
version=$(node-26 -p 'require("./package.json").dependencies["@opencode/server"]')
archive=${OC_ARCHIVE:-"$PWD/cli.tar.gz"}
if [[ ! -f $archive ]]; then
  curl -fLSs --retry 3 -o "$archive" "https://github.com/anomalyco/opencode/releases/download/v$version/opencode-linux-x64.tar.gz"
fi
digest=$(node-26 -p 'require("./package.json").upstream.sha256')
echo "$digest  $archive" | sha256sum -c -
tar -xOf "$archive" opencode > cli.bin
node-26 extract-web.mjs cli.bin web
mkdir server
cp package*.json server.mjs web-ui.mjs LICENSE server/
(
  cd server
  node-26 /usr/bin/npm-26 ci --force --ignore-scripts --omit=optional --no-fund --no-audit
  rm -r node_modules/bun-pty/rust-pty/target/release
  find node_modules -type f -exec chmod a-x {} +
)
chmod -R a+rX server web
find web server -type f -exec file -N {} + > formats
if grep -E ': +((ELF|Mach-O|PE32)|MS-DOS executable)' formats; then exit 1; fi
rpmbuild -bb --define "_binary_payload w6.zstdio" --define "source_dir $PWD" --define "oc_version $version" --define "_rpmdir $PWD/dist" opencode.spec
