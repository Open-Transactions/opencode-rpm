# Unofficial OpenCode RPMs for Fedora 45

Community packaging by Open-Transactions. This is independent of [upstream OpenCode](https://github.com/anomalyco/opencode). [Download the latest unofficial release](https://github.com/Open-Transactions/opencode-rpm/releases/latest).

The two noarch RPMs use Node.js 26 and ripgrep from Fedora. Install the server alone for CLI access. Add the matching web package to serve Rune and its PWA on the same port. Neither package installs a TUI, browser policy, proxy or system service.

## Install and start

Download both RPMs and SHA256SUMS.txt from the same trusted release. The checksums detect transfer errors. The RPMs are unsigned.

```bash
sha256sum -c SHA256SUMS.txt
sudo dnf install ./opencode-server-*.noarch.rpm ./opencode-web-*.noarch.rpm
```

For API-only use, omit the web package from the install command. Restart the process after changing packages.

Run as a dedicated unprivileged user in a private directory. The server can execute shell commands with that account’s privileges. It stores opencode.db in the working directory and loads user configuration from the account’s home. Configure inference there. No model, credentials, or MCP configuration is included.

```bash
umask 077
mkdir -p "$HOME/opencode-work"
cd "$HOME/opencode-work"
read -rsp 'Server password: ' OPENCODE_SERVER_PASSWORD
printf '\n'
export OPENCODE_SERVER_PASSWORD
exec opencode-server
```

The launcher prints its loopback URL. OPENCODE_PORT defaults to 0 for an available port. For remote access, forward a free local port to that loopback port over SSH. Open the forwarded localhost URL, sign in, then use the browser’s install command. Keep the same client origin across visits. A remote HTTPS proxy is another option. Keep the API private. A single shared password does not isolate users.

## Build and release

From the checkout root, use Node.js, Bun 1.2.11 and a running Docker-compatible engine (Colima on macOS). Choose an empty output directory.

```bash
./release.sh dist-rpm
```

The build bundles the existing CLI web handler, installs pinned production dependencies in a disposable Fedora 45 container and extracts the Brotli asset archive from the checksum-pinned upstream release. The x64 executable is read as data. No x64 binary, Node runtime or Bun runtime ships in either RPM. Review the release digest, archive layout, matching web handler and lockfile on each upgrade.

The pinned npm install uses --force because unused FFF packages reject POWER. It skips optional dependencies and lifecycle scripts, removes bun-pty native binaries and rejects native objects before packaging. FFF, file watching, project config, Claude discovery and automatic model catalog fetching are disabled. Ordinary shell commands use the server host. Interactive PTY support is outside this build.

The verification script installs the server and tests authentication, shell, search and SQLite recovery. It then installs the web package and repeats the checks with manifest, icons, JavaScript, service worker and WASM checks. Run verify.sh only inside a clean disposable Fedora 45 environment with the runtime dependencies installed and both files under dist/noarch.

## Updating upstream

Maintain this small repository separately from upstream. No fork merge is required. With GitHub CLI authenticated and npm installed, run the following from a clean branch.

```bash
./update.sh
git diff -- package.json package-lock.json
./release.sh dist-check
```

The updater accepts an optional stable tag such as `v2.7.0`. It pins the Git commit, CLI SHA-256, npm server and matching Effect packages. Review dependency overrides on each update and remove them when upstream ships compatible fixes. Run the offline smoke tests on the target architectures before publishing. The checks cover server functionality and web routes, not every provider integration.

The **Unofficial OpenCode RPMs** workflow supports manual test builds. After committing a reviewed upgrade, push a matching tag such as `unofficial-v2.7.0` to stage a draft release. The workflow checks the tag against the npm version and verifies both installation modes. Download the draft assets and verify the checksums. To repeat the native tests, put the RPMs in `dist/noarch/` inside a disposable Fedora 45 container with Node.js 26, ripgrep and git installed and run `./verify.sh`. Check the browser over a localhost tunnel. Publish the draft after the checks pass. Never reuse a published tag.
