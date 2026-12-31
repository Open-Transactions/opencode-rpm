# build.sh rejects all native binaries before packaging. There are no ELF rpaths to inspect.
%undefine __brp_check_rpaths

Name: opencode-server
Version: %{oc_version}
Release: 1
Summary: Unofficial OpenCode HTTP server for Node.js
License: MIT
URL: https://github.com/Open-Transactions/opencode-rpm
BuildArch: noarch
AutoReqProv: no
Requires: nodejs26, ripgrep, git, /bin/sh

%description
Loopback-only OpenCode server with password authentication.

%package -n opencode-web
Summary: Unofficial OpenCode browser application
Requires: opencode-server = %{version}-%{release}

%description -n opencode-web
Prebuilt Rune browser assets and progressive web app for OpenCode.

%install
cd %{source_dir}
install -Dm755 opencode-server %{buildroot}%{_bindir}/opencode-server
mkdir -p %{buildroot}%{_datadir}
cp -a server %{buildroot}%{_datadir}/opencode-server
cp -a web %{buildroot}%{_datadir}/opencode-web

%files
%{_bindir}/opencode-server
%{_datadir}/opencode-server

%files -n opencode-web
%{_datadir}/opencode-web
