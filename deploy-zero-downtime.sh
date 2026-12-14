#!/usr/bin/env bash
set -Eeuo pipefail

# ProshnoArchive blue/green deployment.
# Run as the CloudPanel site user: proshnoarchive

APP_USER="proshnoarchive"
APP_NAME="proshnoarchive"
DOMAIN="proshnoarchive.com"
BRANCH="main"

BASE="/home/proshnoarchive"
SOURCE="$BASE/htdocs/proshnoarchive.com"
RELEASES="$BASE/releases"
SHARED="$BASE/shared"
SHARED_ENV="$SHARED/.env"
STORAGE="$SHARED/storage/uploads"
NPM_CACHE="$SHARED/npm-cache"
DEPS_CACHE="$SHARED/dependencies"
NEXT_CACHE="$SHARED/next-cache"

NODE_HOME="$BASE/.nvm/versions/node/v22.24.0"
NODE_BIN="$NODE_HOME/bin"
NODE="$NODE_BIN/node"
NPM="$NODE_BIN/npm"
PM2="$NODE_BIN/pm2"

PORT_A=3002
PORT_B=3003
INITIAL_NGINX_PORT=3003
HELPER="/usr/local/sbin/proshnoarchive-nginx-switch"

KEEP_RELEASES=3
DRAIN_SECONDS="${DRAIN_SECONDS:-30}"
HEALTH_TIMEOUT="${HEALTH_TIMEOUT:-120}"
RUN_MIGRATIONS="${RUN_MIGRATIONS:-0}"

STATE_FILE="$BASE/.proshnoarchive_active"

log() { printf '\n[%s] %s\n' "$(date '+%F %T')" "$*"; }
die() { log "ERROR: $*"; exit 1; }

[[ "$(id -un)" == "$APP_USER" ]] || die "Run this script as $APP_USER, not root."
[[ -d "$SOURCE/.git" ]] || die "Git repository not found at $SOURCE"
[[ -x "$NODE" ]] || die "Node 22 not found at $NODE"
[[ -x "$NPM" ]] || die "npm not found at $NPM"
[[ -x "$PM2" ]] || die "PM2 not found at $PM2"
[[ -x "$HELPER" ]] || die "Nginx helper missing. Run scripts/install-proshnoarchive-nginx-switch.sh as root first."
sudo -n "$HELPER" --check || die "Nginx helper check failed or sudo permission is missing."
[[ -f "$SHARED_ENV" ]] || die "Missing $SHARED_ENV. Create it from .env.example and configure production values first."

export PATH="$NODE_BIN:/usr/local/bin:/usr/bin:/bin"
export PM2_HOME="$BASE/.pm2"
export NODE_ENV=production

# Validate required keys without displaying secret values.
for key in DATABASE_URL SESSION_SECRET TOTP_ENCRYPTION_KEY IP_HASH_SALT STORAGE_LOCAL_ROOT APP_URL; do
  grep -Eq "^[[:space:]]*${key}=[^[:space:]]*[^[:space:]]" "$SHARED_ENV" \
    || die "Missing or empty $key in $SHARED_ENV"
done

grep -Eq '^APP_URL=https://proshnoarchive\.com/?$' "$SHARED_ENV" \
  || die "Set APP_URL=https://proshnoarchive.com in shared .env"
grep -Eq '^STORAGE_LOCAL_ROOT=/home/proshnoarchive/shared/storage/uploads/?$' "$SHARED_ENV" \
  || die "Set STORAGE_LOCAL_ROOT=/home/proshnoarchive/shared/storage/uploads in shared .env"

mkdir -p "$RELEASES" "$STORAGE" "$NPM_CACHE" "$DEPS_CACHE" "$NEXT_CACHE"
chmod 700 "$SHARED"
chmod 700 "$STORAGE" "$NPM_CACHE" "$DEPS_CACHE" "$NEXT_CACHE"
export npm_config_cache="$NPM_CACHE"
export npm_config_audit=false
export npm_config_fund=false
export NEXT_TELEMETRY_DISABLED=1

cd "$SOURCE"
log "Fetching origin/$BRANCH"
git fetch --prune origin "$BRANCH"

COMMIT="$(git rev-parse "origin/$BRANCH")"
SHORT_COMMIT="$(git rev-parse --short=8 "$COMMIT")"
STAMP="$(date +%Y%m%d-%H%M%S)"
RELEASE="$RELEASES/${STAMP}-${SHORT_COMMIT}"

if [[ -f "$STATE_FILE" ]]; then
  mapfile -t ACTIVE_STATE < "$STATE_FILE"
  OLD_PORT="${ACTIVE_STATE[0]:-}"
  OLD_RELEASE="${ACTIVE_STATE[1]:-}"
  OLD_PM2="${ACTIVE_STATE[2]:-$APP_NAME}"
  [[ "$OLD_PORT" == "$PORT_A" || "$OLD_PORT" == "$PORT_B" ]] || die "Invalid active-port state: $OLD_PORT"
  NEW_PORT="$([[ "$OLD_PORT" == "$PORT_A" ]] && echo "$PORT_B" || echo "$PORT_A")"
  FIRST_DEPLOY=0
  curl -fsS --max-time 5 -H "Host: $DOMAIN" "http://127.0.0.1:$OLD_PORT/" >/dev/null \
    || die "Recorded active app on port $OLD_PORT is not healthy; refusing to deploy."
  pm2 describe "$OLD_PM2" >/dev/null 2>&1 || die "Active PM2 app '$OLD_PM2' is missing."
else
  # Existing CloudPanel config points to 3003, but neither port is currently in use.
  OLD_PORT="$INITIAL_NGINX_PORT"
  NEW_PORT="$PORT_A"
  OLD_RELEASE=""
  OLD_PM2=""
  FIRST_DEPLOY=1
  if ss -lnt | grep -qE "127\.0\.0\.1:${NEW_PORT}[[:space:]]|0\.0\.0\.0:${NEW_PORT}[[:space:]]"; then
    die "Port $NEW_PORT is already occupied; refusing first deployment."
  fi
fi

log "Preparing release $RELEASE"
git worktree add --detach "$RELEASE" "$COMMIT"

SWITCHED=0
COMMITTED=0
NEW_STARTED=0
cleanup_on_error() {
  status=$?
  if [[ $status -ne 0 ]]; then
    log "Deployment failed; starting rollback/cleanup."
    # If traffic was switched but state was not committed, restore the previous
    # target before stopping the new process.
    if [[ "$SWITCHED" == "1" && "$COMMITTED" != "1" ]]; then
      rollback_port="$INITIAL_NGINX_PORT"
      [[ "$FIRST_DEPLOY" == "1" ]] || rollback_port="$OLD_PORT"
      log "Restoring Nginx to port $rollback_port."
      sudo -n "$HELPER" "$rollback_port" || log "WARNING: automatic Nginx rollback failed."
    fi
    if [[ "$NEW_STARTED" == "1" ]]; then
      pm2 delete "$APP_NAME-$NEW_PORT" >/dev/null 2>&1 || true
      pm2 save >/dev/null 2>&1 || true
    fi
    if [[ -d "$RELEASE" ]]; then
      git worktree remove --force "$RELEASE" >/dev/null 2>&1 || true
    fi
  fi
  exit "$status"
}
trap cleanup_on_error EXIT

ln -s "$SHARED_ENV" "$RELEASE/.env"
ln -s "$STORAGE" "$RELEASE/storage"

cd "$RELEASE"

# Dependency cache key includes both manifests, exact Node version and platform.
# node_modules is shared only for an identical dependency manifest/runtime tuple.
NODE_VERSION="$("$NODE" --version)"
NODE_PLATFORM="$("$NODE" -p 'process.platform + "-" + process.arch')"
DEPS_HASH="$(sha256sum package.json package-lock.json | sha256sum | cut -d' ' -f1)"
DEPS_DIR="$DEPS_CACHE/${NODE_VERSION}-${NODE_PLATFORM}-${DEPS_HASH}"

if [[ -d "$DEPS_DIR/node_modules" && -f "$DEPS_DIR/.complete" ]]; then
  log "Reusing dependency cache: $DEPS_DIR"
  cp -a "$DEPS_DIR/node_modules" "$RELEASE/node_modules"
else
  log "Dependency cache miss; running npm ci (download cache is persistent)"
  rm -rf "$DEPS_DIR"
  npm ci --cache "$NPM_CACHE" --prefer-offline --no-audit --no-fund
  mkdir -p "$DEPS_DIR"
  mv "$RELEASE/node_modules" "$DEPS_DIR/node_modules"
  printf '%s\n' "$DEPS_HASH" > "$DEPS_DIR/.complete"
  cp -a "$DEPS_DIR/node_modules" "$RELEASE/node_modules"
fi

log "Restoring persistent Next.js build cache"
mkdir -p "$RELEASE/.next/cache"
if [[ -d "$NEXT_CACHE" ]]; then
  cp -a "$NEXT_CACHE/." "$RELEASE/.next/cache/"
fi

log "Generating Prisma client"
npm run db:generate

if [[ "$RUN_MIGRATIONS" == "1" ]]; then
  log "RUN_MIGRATIONS=1: applying production migrations"
  npm run db:migrate
else
  log "Skipping database migrations (set RUN_MIGRATIONS=1 to enable)"
fi

log "Building Next.js production bundle"
npm run build

# Save the reusable Next.js cache for the next release. Cache data is disposable;
# a failed/empty cache never blocks deployment.
if [[ -d "$RELEASE/.next/cache" ]]; then
  cp -a "$RELEASE/.next/cache/." "$NEXT_CACHE/" || log "WARNING: could not fully persist Next.js cache."
fi

# Keep older hashed assets available during the browser transition window.
if [[ -n "$OLD_RELEASE" && -d "$OLD_RELEASE/.next/static" ]]; then
  mkdir -p "$RELEASE/.next/static"
  cp -an "$OLD_RELEASE/.next/static/." "$RELEASE/.next/static/" || true
fi

APP_ID="$APP_NAME-$NEW_PORT"
log "Starting $APP_ID on port $NEW_PORT"
pm2 delete "$APP_ID" >/dev/null 2>&1 || true
NEW_STARTED=1
pm2 start "$RELEASE/node_modules/next/dist/bin/next" \
  --name "$APP_ID" \
  --interpreter "$NODE" \
  --cwd "$RELEASE" \
  -- start --hostname 127.0.0.1 --port "$NEW_PORT"
pm2 save

log "Waiting for new release health check"
deadline=$((SECONDS + HEALTH_TIMEOUT))
healthy=0
while (( SECONDS < deadline )); do
  if curl -fsS --max-time 5 -H "Host: $DOMAIN" "http://127.0.0.1:$NEW_PORT/" >/dev/null; then
    healthy=1
    break
  fi
  sleep 2
done
[[ "$healthy" == "1" ]] || die "New release failed health check on port $NEW_PORT."

log "Switching only the ProshnoArchive Nginx vhost to port $NEW_PORT"
sudo -n "$HELPER" "$NEW_PORT"
SWITCHED=1

if ! curl -kfsS --max-time 15 --resolve "$DOMAIN:443:127.0.0.1" "https://$DOMAIN/" >/dev/null; then
  log "HTTPS verification failed after Nginx switch"
  if [[ "$FIRST_DEPLOY" == "0" ]]; then
    sudo -n "$HELPER" "$OLD_PORT" || true
  else
    sudo -n "$HELPER" "$INITIAL_NGINX_PORT" || true
  fi
  SWITCHED=0
  die "Post-switch HTTPS check failed; rollback attempted."
fi

printf '%s\n%s\n%s\n' "$NEW_PORT" "$RELEASE" "$APP_ID" > "$STATE_FILE.tmp"
chmod 600 "$STATE_FILE.tmp"
mv -f "$STATE_FILE.tmp" "$STATE_FILE"
COMMITTED=1

log "Deployment is live on port $NEW_PORT ($SHORT_COMMIT)."

if [[ "$FIRST_DEPLOY" == "0" && -n "$OLD_PM2" && "$OLD_PM2" != "$APP_ID" ]]; then
  log "Waiting ${DRAIN_SECONDS}s before retiring previous process"
  sleep "$DRAIN_SECONDS"
  pm2 delete "$OLD_PM2" >/dev/null 2>&1 || true
  pm2 save
fi

# Keep the current release and a few previous releases.
mapfile -t OLD_DIRS < <(find "$RELEASES" -mindepth 1 -maxdepth 1 -type d -printf '%T@ %p\n' | sort -rn | awk -v keep="$KEEP_RELEASES" 'NR > keep {$1=""; sub(/^ /,""); print}')
for dir in "${OLD_DIRS[@]}"; do
  [[ "$dir" == "$RELEASE" ]] && continue
  git worktree remove --force "$dir" >/dev/null 2>&1 || rm -rf -- "$dir"
done

trap - EXIT
log "Deployment completed successfully."
log "Cache status: dependencies keyed by package manifests + Node runtime; npm downloads and Next.js build cache persisted under $SHARED."
