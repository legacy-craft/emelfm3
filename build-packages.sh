#!/usr/bin/env bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

OUTPUT_DIR="$SCRIPT_DIR/packages"
mkdir -p "$OUTPUT_DIR"

VERSION="1.0"
PKGNAME="emelfm3"

echo "=== Building Debian (.deb) package ==="
DEB_ROOT="$(mktemp -d)"
mkdir -p "$DEB_ROOT/DEBIAN"
mkdir -p "$DEB_ROOT/usr/bin"
mkdir -p "$DEB_ROOT/usr/share/applications"
mkdir -p "$DEB_ROOT/usr/share/doc/$PKGNAME"
mkdir -p "$DEB_ROOT/usr/share/licenses/$PKGNAME"

cat << EOF > "$DEB_ROOT/DEBIAN/control"
Package: $PKGNAME
Version: $VERSION-1
Section: utils
Priority: optional
Architecture: all
Depends: python3, python3-gi, gir1.2-gtk-3.0
Maintainer: legacy-craft <https://github.com/legacy-craft/emelfm3>
Description: Lightweight orthodox dual-pane file manager in Python 3 and GTK 3
 emelFM3 is a lightweight, single-file orthodox dual-pane file manager
 for Linux inspired by emelFM and emelFM2.
EOF

install -Dm755 emelfm3.py "$DEB_ROOT/usr/bin/$PKGNAME"
install -Dm644 emelfm3.desktop "$DEB_ROOT/usr/share/applications/$PKGNAME.desktop"
install -Dm644 LICENSE "$DEB_ROOT/usr/share/licenses/$PKGNAME/LICENSE"
install -Dm644 README.md "$DEB_ROOT/usr/share/doc/$PKGNAME/README.md"

DEB_FILE="$OUTPUT_DIR/${PKGNAME}_${VERSION}-1_all.deb"
dpkg-deb --build --root-owner-group "$DEB_ROOT" "$DEB_FILE"
rm -rf "$DEB_ROOT"
echo "Created: $DEB_FILE"

echo ""
echo "=== Building Red Hat / Fedora (.rpm) package ==="
RPM_ROOT="$(mktemp -d)"
mkdir -p "$RPM_ROOT/BUILD" "$RPM_ROOT/RPMS" "$RPM_ROOT/SOURCES" "$RPM_ROOT/SPECS" "$RPM_ROOT/SRPMS"
cp emelfm3.py emelfm3.desktop LICENSE README.md "$RPM_ROOT/SOURCES/"
cp emelfm3.spec "$RPM_ROOT/SPECS/"

rpmbuild --define "_topdir $RPM_ROOT" -bb "$RPM_ROOT/SPECS/emelfm3.spec" > /dev/null
RPM_BUILT=$(find "$RPM_ROOT/RPMS" -name "*.rpm" | head -n 1)
RPM_DEST="$OUTPUT_DIR/$(basename "$RPM_BUILT")"
cp "$RPM_BUILT" "$RPM_DEST"
rm -rf "$RPM_ROOT"
echo "Created: $RPM_DEST"

echo ""
echo "=== Package generation complete! ==="
ls -lh "$OUTPUT_DIR"
