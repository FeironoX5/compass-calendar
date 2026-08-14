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

ENV_FILE=${COMPASS_BACKUP_ENV_FILE:-"$INSTALL_DIR/.env"}
if [ -f "$ENV_FILE" ]; then
  # The self-host environment is trusted operator configuration.
  # shellcheck disable=SC1090
  . "$ENV_FILE"
fi

PROJECT_NAME=${COMPASS_BACKUP_PROJECT_NAME:-${COMPOSE_PROJECT_NAME:-$(basename "$INSTALL_DIR")}}
STATE_ROOT=${XDG_STATE_HOME:-"$HOME/.local/state"}
STATE_DIR=${COMPASS_BACKUP_STATE_DIR:-"$STATE_ROOT/compass-drive-backup/$PROJECT_NAME"}
STATE_FILE=$STATE_DIR/last-successful-backup
LOCK_FILE=$STATE_DIR/lock
REMOTE=${COMPASS_BACKUP_RCLONE_REMOTE:-}

MODE=backup
case ${1:-} in
  "") ;;
  --check) MODE=check ;;
  --force) MODE=force ;;
  *)
    printf 'Usage: %s [--check|--force]\n' "$0" >&2
    exit 2
    ;;
esac

fail() {
  printf 'Compass backup: %s\n' "$*" >&2
  exit 1
}

require_command() {
  command -v "$1" >/dev/null 2>&1 || fail "$1 is required"
}

require_command docker
require_command flock
require_command rclone
require_command sha256sum
require_command tar

[ -n "$REMOTE" ] || fail "set COMPASS_BACKUP_RCLONE_REMOTE to an encrypted rclone remote path"

remote_name=${REMOTE%%:*}
[ "$remote_name" != "$REMOTE" ] || fail "rclone remote must include a colon, for example compass-drive-crypt:backups"
remote_config=$(rclone config show "$remote_name") || fail "cannot read rclone remote configuration: $remote_name"
printf '%s\n' "$remote_config" | grep -Eq '^type[[:space:]]*=[[:space:]]*crypt$' ||
  fail "rclone remote $remote_name must be a crypt remote; refusing an unencrypted upload"

mkdir -p "$STATE_DIR"
chmod 700 "$STATE_DIR"
exec 9>"$LOCK_FILE"
flock -n 9 || fail "another backup check is already running"

service_container() {
  service=$1
  docker ps \
    --filter "label=com.docker.compose.project=$PROJECT_NAME" \
    --filter "label=com.docker.compose.service=$service" \
    --format '{{.ID}}' | sed -n '1p'
}

MONGO_CONTAINER=$(service_container mongo)
POSTGRES_CONTAINER=$(service_container supertokens-db)
[ -n "$MONGO_CONTAINER" ] || fail "running Mongo container not found for Compose project $PROJECT_NAME"
[ -n "$POSTGRES_CONTAINER" ] || fail "running SuperTokens PostgreSQL container not found for Compose project $PROJECT_NAME"

mongo_fingerprint() {
  docker exec "$MONGO_CONTAINER" bash -lc \
    'mongosh --quiet --username "$MONGO_INITDB_ROOT_USERNAME" --password "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --eval '\''const excluded=new Set(["admin","config","local"]); const names=db.adminCommand({listDatabases:1,nameOnly:true}).databases.map((item)=>item.name).filter((name)=>!excluded.has(name)).sort(); for (const name of names) { const result=db.getSiblingDB(name).runCommand({dbHash:1}); if (result.ok !== 1) quit(1); print(name+":"+result.md5); }'\'''
}

postgres_fingerprint() {
  docker exec "$POSTGRES_CONTAINER" sh -lc \
    'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Atc "select pg_postmaster_start_time(), coalesce(stats_reset, pg_postmaster_start_time()), tup_inserted, tup_updated, tup_deleted from pg_stat_database where datname=current_database();"'
}

fingerprint_payload=$(printf '%s\n%s\n' \
  "$(mongo_fingerprint)" \
  "$(postgres_fingerprint)")
fingerprint=$(printf '%s' "$fingerprint_payload" | sha256sum | awk '{print $1}')
previous_fingerprint=
if [ -r "$STATE_FILE" ]; then
  previous_fingerprint=$(sed -n 's/^fingerprint=//p' "$STATE_FILE")
fi

if [ "$MODE" != force ] && [ "$fingerprint" = "$previous_fingerprint" ]; then
  printf '%s\n' "Compass backup: unchanged ($fingerprint)"
  exit 0
fi

if [ "$MODE" = check ]; then
  printf '%s\n' "Compass backup: changes detected ($fingerprint)"
  exit 3
fi

WORK_DIR=$(mktemp -d "${TMPDIR:-/tmp}/compass-drive-backup.XXXXXX")
chmod 700 "$WORK_DIR"
cleanup() {
  rm -rf "$WORK_DIR"
}
trap cleanup EXIT HUP INT TERM
umask 077

STAMP=$(date -u +%Y%m%dT%H%M%SZ)
OBJECT_NAME="compass-$STAMP-$fingerprint.tar.gz"
ARCHIVE=$WORK_DIR/$OBJECT_NAME

printf '%s\n' "Compass backup: changes detected; creating logical dumps"
docker exec "$MONGO_CONTAINER" bash -lc \
  'mongodump --quiet --username "$MONGO_INITDB_ROOT_USERNAME" --password "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --archive --gzip --oplog' \
  >"$WORK_DIR/mongo.archive.gz"
docker exec "$POSTGRES_CONTAINER" sh -lc \
  'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom --no-owner --no-acl' \
  >"$WORK_DIR/supertokens.dump"

{
  printf 'createdAt=%s\n' "$STAMP"
  printf 'fingerprint=%s\n' "$fingerprint"
  printf 'composeProject=%s\n' "$PROJECT_NAME"
  sha256sum "$WORK_DIR/mongo.archive.gz" "$WORK_DIR/supertokens.dump"
} >"$WORK_DIR/manifest.txt"

tar -C "$WORK_DIR" -czf "$ARCHIVE" \
  mongo.archive.gz supertokens.dump manifest.txt

remote_path=${REMOTE%/}/$OBJECT_NAME
rclone copyto "$ARCHIVE" "$remote_path" --immutable

STATE_TEMP=$STATE_FILE.tmp
{
  printf 'fingerprint=%s\n' "$fingerprint"
  printf 'uploadedAt=%s\n' "$STAMP"
  printf 'remoteObject=%s\n' "$remote_path"
} >"$STATE_TEMP"
mv "$STATE_TEMP" "$STATE_FILE"

printf '%s\n' "Compass backup: uploaded encrypted snapshot to $remote_path"
