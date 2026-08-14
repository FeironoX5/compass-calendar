#!/bin/sh

set -eu

SCRIPT_PATH=$0
case $SCRIPT_PATH in
  */*) ;;
  *) SCRIPT_PATH=$(command -v "$SCRIPT_PATH" 2>/dev/null || printf '%s\n' "$SCRIPT_PATH") ;;
esac

INSTALL_DIR=$(CDPATH= cd "$(dirname "$SCRIPT_PATH")" 2>/dev/null && pwd -P)
[ -n "$INSTALL_DIR" ] || {
  printf '%s\n' "Compass backup: could not determine the install directory." >&2
  exit 1
}

REMOTE=${1:-${COMPASS_BACKUP_RCLONE_REMOTE:-}}
usage() {
  printf '%s\n' "Usage: $0 <encrypted-rclone-remote:path>" >&2
  exit 2
}

[ -n "$REMOTE" ] || usage
case $REMOTE in
  *:*) ;;
  *) usage ;;
esac
case $REMOTE in
  *[!A-Za-z0-9_.:/-]* | *:*:* | :* | *:) usage ;;
esac

RCLONE_BIN=$(command -v rclone 2>/dev/null || true)
[ -n "$RCLONE_BIN" ] || {
  printf '%s\n' "Compass backup: rclone is required." >&2
  exit 1
}
command -v systemctl >/dev/null 2>&1 || {
  printf '%s\n' "Compass backup: systemctl is required." >&2
  exit 1
}

UNIT_DIR=${XDG_CONFIG_HOME:-"$HOME/.config"}/systemd/user
BACKUP_SCRIPT=$INSTALL_DIR/drive-backup.sh
SERVICE_FILE=$UNIT_DIR/compass-drive-backup.service
TIMER_FILE=$UNIT_DIR/compass-drive-backup.timer

escape_systemd_value() {
  printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g'
}

BACKUP_SCRIPT_ESCAPED=$(escape_systemd_value "$BACKUP_SCRIPT")
REMOTE_ESCAPED=$(escape_systemd_value "$REMOTE")
RCLONE_DIR_ESCAPED=$(escape_systemd_value "$(dirname "$RCLONE_BIN")")

mkdir -p "$UNIT_DIR"
umask 077

cat >"$SERVICE_FILE" <<EOF
[Unit]
Description=Back up changed Compass data to encrypted Google Drive storage
Documentation=file://$INSTALL_DIR/../docs/self-hosting/backup-and-restore.md

[Service]
Type=oneshot
Environment="PATH=$RCLONE_DIR_ESCAPED:/usr/local/bin:/usr/bin:/bin"
Environment="COMPASS_BACKUP_RCLONE_REMOTE=$REMOTE_ESCAPED"
ExecStart="$BACKUP_SCRIPT_ESCAPED"
UMask=0077
Nice=10
IOSchedulingClass=best-effort
IOSchedulingPriority=7
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
LockPersonality=true
RestrictSUIDSGID=true
EOF

cat >"$TIMER_FILE" <<'EOF'
[Unit]
Description=Check hourly for changed Compass data to back up

[Timer]
OnCalendar=hourly
Persistent=true
RandomizedDelaySec=5m
AccuracySec=1m
Unit=compass-drive-backup.service

[Install]
WantedBy=timers.target
EOF

systemctl --user daemon-reload
systemctl --user enable --now compass-drive-backup.timer

printf '%s\n' "Installed and enabled compass-drive-backup.timer."
printf '%s\n' "Run now: systemctl --user start compass-drive-backup.service"
