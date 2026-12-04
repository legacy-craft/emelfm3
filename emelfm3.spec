Name:           emelfm3
Version:        1.0
Release:        1%{?dist}
Summary:        Lightweight orthodox dual-pane file manager in Python 3 and GTK 3
License:        GPL-3.0-only
URL:            https://github.com/legacy-craft/emelfm3
BuildArch:      noarch

Requires:       python3
Requires:       python3-gobject
Requires:       gtk3

%description
emelFM3 is a lightweight, single-file orthodox dual-pane file manager for Linux
built with Python 3 and GTK 3, inspired by the classic emelFM and emelFM2.

%prep
# Single-file architecture, no extraction needed

%build
# No compilation required for Python script

%install
rm -rf %{buildroot}
install -Dm755 %{_sourcedir}/emelfm3.py %{buildroot}%{_bindir}/emelfm3
install -Dm644 %{_sourcedir}/emelfm3.desktop %{buildroot}%{_datadir}/applications/emelfm3.desktop
install -Dm644 %{_sourcedir}/LICENSE %{buildroot}%{_datadir}/licenses/%{name}/LICENSE
install -Dm644 %{_sourcedir}/README.md %{buildroot}%{_docdir}/%{name}/README.md

%files
%{_bindir}/emelfm3
%{_datadir}/applications/emelfm3.desktop
%{_datadir}/licenses/%{name}/LICENSE
%{_docdir}/%{name}/README.md

%changelog
* Fri Dec 04 2026 legacy-craft <https://github.com/legacy-craft/emelfm3> - 1.0-1
- Initial release v1.0
