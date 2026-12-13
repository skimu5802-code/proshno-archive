#!/usr/bin/env bash
set -Eeuo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
HELPER="$ROOT/scripts/proshnoarchive-nginx-switch"
DEST="/usr/local/sbin/proshnoarchive-nginx-switch"

[[ $EUID -eq 0 ]] || { echo "Run as root: sudo bash scripts/install-proshnoarchive-nginx-switch.sh"; exit 1; }
[[ -f "$HELPER" ]] || { echo "Missing $HELPER"; exit 1; }

install -o root -g root -m 0755 "$HELPER" "$DEST"

# Permit only this exact helper, not arbitrary root commands, to the site user.
SUDOERS="/etc/sudoers.d/proshnoarchive-nginx-switch"
printf 'proshnoarchive ALL=(root) NOPASSWD: %s\n' "$DEST" > "$SUDOERS"
chmod 0440 "$SUDOERS"
visudo -cf "$SUDOERS"

"$DEST" --check
echo "Installed $DEST and validated its Nginx target."
