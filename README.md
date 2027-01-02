# Unofficial OpenCode RPMs for Fedora 45

Community packaging by Open-Transactions. This is independent of [upstream OpenCode](https://github.com/anomalyco/opencode). [Download the latest unofficial release](https://github.com/Open-Transactions/opencode-rpm/releases/latest).

The two noarch RPMs use Node.js 26 and ripgrep from Fedora. Install the server alone for CLI access. Add the matching web package to serve Rune and its PWA on the same port. The server includes an opt-in systemd template and an unprivileged opencode account. No service starts on installation. Neither package installs a TUI, browser policy or proxy.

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

The launcher prints its listening URL and defaults to loopback. OPENCODE_PORT defaults to 0 for an available port. For remote access with this default, forward a free local port to that loopback port over SSH. Open the forwarded localhost URL, sign in, then use the browser’s install command. Keep the same client origin across visits. A remote HTTPS proxy is another option. Keep the API private. A single shared password does not isolate users.

## Optional systemd instances

Choose an unused port from 1024 to 65535. For example, to run on 4096, prepare the following files once. Preserve existing files if upgrading.

```bash
port=4096
sudo install -d -o root -g opencode -m 0750 /etc/opencode/$port
sudoedit /etc/opencode/$port/opencode.jsonc
sudo chown root:opencode /etc/opencode/$port/opencode.jsonc
sudo chmod 0640 /etc/opencode/$port/opencode.jsonc
sudo touch /etc/opencode/$port/env.conf
sudo chown root:root /etc/opencode/$port/env.conf
sudo chmod 0600 /etc/opencode/$port/env.conf
sudoedit /etc/opencode/$port/env.conf
```

Use `{}` or your provider configuration in opencode.jsonc. In env.conf set `OPENCODE_SERVER_PASSWORD` to a unique strong password using a single `NAME=value` line. The optional /etc/opencode/common.env loads first. Leave OPENCODE_PORT and the directory variables to the unit. The launcher honors OPENCODE_CONFIG over XDG defaults.

```bash
sudo systemctl enable --now opencode-server@$port.service
sudo systemctl status opencode-server@$port.service
```

Restart each instance after upgrades or configuration changes. An existing /etc/systemd/system/opencode-server@.service takes precedence over the packaged template. Compare it with /usr/lib/systemd/system/opencode-server@.service before adopting changes.

Each port gets a private working directory and database under /var/lib/opencode/PORT/work, separate home, data and state directories alongside it, cache under /var/cache/opencode/PORT and runtime files under /run/opencode/PORT. The service creates no login runtime directory for another user. All instances run as the same Unix account and can access each other’s data. Use separate containers or accounts for mutually untrusted users.

### Custom unit overrides

Check the active unit with `systemctl show opencode-server@4096 -p FragmentPath -p ConfigurationDirectory -p StateDirectory`. OpenCode initializes `$XDG_CONFIG_HOME/opencode` even when OPENCODE_CONFIG points to a separate file. The packaged template provisions this directory with `ConfigurationDirectory=opencode/%i/opencode`.

If a custom unit sets `XDG_CONFIG_HOME=/var/lib/opencode/%i/config`, add a separate `StateDirectory=opencode/%i/config` line under `[Service]` alongside the existing state directories. This lets systemd create the writable directory for the service account. Keep the administrator’s configuration and password files protected. Run `sudo systemctl daemon-reload` after editing a unit and restart affected instances.

## Bind to a local IPv4 address

Revision 4 and later listen on 127.0.0.1 by default. To allow remote connections, use `ip -br -4 address` to find an IPv4 address assigned to the server. Set `OPENCODE_HOST` in **`/etc/opencode/common.env`** to share the address across instances. For example, on a host assigned 192.0.2.10, use this line.

```ini
OPENCODE_HOST=192.0.2.10
```

The unit reads `/etc/opencode/PORT/env.conf` last. Set `OPENCODE_HOST` there to override the shared address for one instance. Use `127.0.0.1` to keep that instance local. Keep each instance’s password in its own file. Use a single IPv4 address without a prefix length. Blank values, DNS names and wildcard binds are rejected.

Restart each affected instance and check the listener with `sudo ss -ltnp`. If the address is unavailable at boot, the packaged service retries. The API and optional web app share one listener. Restrict access to trusted clients with your firewall. The server uses HTTP.

## Browser installation

Use HTTPS or an SSH tunnel to localhost for PWA installation. If the page loads but the browser offers no install icon, check `window.isSecureContext` in the browser console and inspect **Application → Manifest** and **Service Workers** in Chromium DevTools. A browser may offer a manual install command even when automatic installation prompts are unavailable.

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

The **Unofficial OpenCode RPMs** workflow supports manual test builds. After committing a reviewed upgrade, push a matching tag such as `unofficial-v2.7.0-4` (upstream version plus RPM Release, reset to 1 for a new upstream version) to stage a draft release. The workflow checks the tag against the npm version and RPM revision and verifies both installation modes. Download the draft assets and verify the checksums. To repeat the native tests, put the RPMs in `dist/noarch/` inside a disposable Fedora 45 container with Node.js 26, ripgrep and git installed and run `./verify.sh`. Check the browser over a localhost tunnel. Publish the draft after the checks pass. Never reuse a published tag.
