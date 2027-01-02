1. Exercise authenticated API, shell, search and database recovery on installed packages.
2. Check web routes with the optional RPM absent and present, including manifest, icons, service worker, WASM and API authentication.
3. Reuse upstream web serving and pinned release assets. Exclude native payloads.
4. Install identical artifacts in disposable Fedora containers on ARM and POWER. Verify browser behavior over SSH.
5. Gate release artifacts on package checks. Require an explicit release tag to publish.

## Service instances

1. Verify an explicit configuration file overrides XDG defaults. Confirm the previous launcher fails this test.
2. Pass the file to the server and package an opt-in service template with per-port directories.
3. Check the unit, service account and configuration on install and upgrade. Run both package modes before publication.

## IPv4 listener

1. Check the default and a second address against revision 3, including the reported URL.
2. Pass a specific IPv4 address into the existing listener. Reject wildcard and malformed values.
3. Verify the RPM on a private container network and on POWER. Keep loopback as the default.
