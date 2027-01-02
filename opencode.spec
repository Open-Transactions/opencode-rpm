# build.sh rejects all native binaries before packaging. There are no ELF rpaths to inspect.
%undefine __brp_check_rpaths

Name: opencode-server
Version: %{oc_version}
Release: 3
Summary: Unofficial OpenCode HTTP server for Node.js
License: MIT
URL: https://github.com/Open-Transactions/opencode-rpm
BuildArch: noarch
AutoReq: no
BuildRequires: systemd-rpm-macros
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
install -Dm644 opencode-server@.service %{buildroot}%{_unitdir}/opencode-server@.service
install -Dm644 opencode.sysusers %{buildroot}%{_sysusersdir}/opencode.conf
install -Dm755 opencode-server %{buildroot}%{_bindir}/opencode-server
mkdir -p %{buildroot}%{_datadir}
cp -a server %{buildroot}%{_datadir}/opencode-server
cp -a web %{buildroot}%{_datadir}/opencode-web

%post
%systemd_post opencode-server@.service

%preun
%systemd_preun opencode-server@.service

%postun
%systemd_postun opencode-server@.service

%files
%{_unitdir}/opencode-server@.service
%{_sysusersdir}/opencode.conf
%{_bindir}/opencode-server
%{_datadir}/opencode-server

%files -n opencode-web
%{_datadir}/opencode-web
