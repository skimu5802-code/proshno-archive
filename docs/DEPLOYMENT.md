# ProshnoArchive zero-downtime deployment

This kit is scoped to `/home/proshnoarchive` and the `proshnoarchive.com` Nginx vhost.
It uses Node.js `v22.24.0` and blue/green ports `3002` and `3003`. It does not modify
Sandhi's `3000/3001` ports, PM2 app, or Nginx configuration.

## 1. Prepare production environment (one time)

Run as root:

```bash
mkdir -p /home/proshnoarchive/shared/storage/uploads
chown -R proshnoarchive:proshnoarchive /home/proshnoarchive/shared
chmod 700 /home/proshnoarchive/shared /home/proshnoarchive/shared/storage/uploads
```

As `proshnoarchive`, create the environment file:

```bash
cp /home/proshnoarchive/htdocs/proshnoarchive.com/.env.example \
   /home/proshnoarchive/shared/.env
nano /home/proshnoarchive/shared/.env
```

Set real production values. At minimum, ensure these keys are present and non-empty:

```dotenv
NODE_ENV=production
APP_URL=https://proshnoarchive.com
DATABASE_URL=postgresql://DB_USER:DB_PASSWORD@127.0.0.1:5432/DB_NAME?schema=public
SESSION_SECRET=REPLACE_WITH_LONG_RANDOM_SECRET
TOTP_ENCRYPTION_KEY=REPLACE_WITH_LONG_RANDOM_KEY
IP_HASH_SALT=REPLACE_WITH_RANDOM_SALT
STORAGE_LOCAL_ROOT=/home/proshnoarchive/shared/storage/uploads
```

Do not use the example database credentials or placeholder secrets. Ensure the database
exists and the PostgreSQL user has the required permissions. Protect the file:

```bash
chmod 600 /home/proshnoarchive/shared/.env
```

The deployment script deliberately does not create or overwrite secrets. It also does not
run migrations by default.

## 2. Install PM2 and the Nginx switch helper (one time)

As `proshnoarchive`, make sure Node 22 is active and install PM2 into that Node version:

```bash
export PATH="$HOME/.nvm/versions/node/v22.24.0/bin:$PATH"
npm install -g pm2
```

Push this repository update, then on the VPS:

```bash
cd /home/proshnoarchive/htdocs/proshnoarchive.com
git pull origin main
sudo bash scripts/install-proshnoarchive-nginx-switch.sh
```

The installer finds the single Nginx config containing `proshnoarchive.com`, validates that
it has exactly one proxy target on port 3002 or 3003, installs a root-owned helper, and grants
the site user permission to run only that helper. It backs up the vhost before each switch.
If validation fails, it stops rather than editing an ambiguous config.

## 3. Deploy

Run as the site user:

```bash
cd /home/proshnoarchive/htdocs/proshnoarchive.com
bash deploy-zero-downtime.sh
```

For future deployments, push changes to `main`, then run the same command. It fetches the
latest commit, builds a new release in a separate directory, starts it on the inactive port,
checks its local health, switches only the ProshnoArchive vhost, verifies HTTPS, then retires
the previous PM2 process after a drain period.

## 4. Fast deployment caches

The script keeps reusable caches outside release directories under `/home/proshnoarchive/shared/`:

- `dependencies/`: a `node_modules` cache keyed by `package.json`, `package-lock.json`, exact
  Node.js version, and platform. If those inputs are unchanged, the next release reuses the
  cached dependencies and skips `npm ci`. When dependencies or the Node runtime change, a new
  cache is created and `npm ci` runs once for that cache key.
- `npm-cache/`: npm's download cache. It is used when a new dependency cache must be installed,
  so already downloaded package tarballs can be reused.
- `next-cache/`: reusable Next.js build cache copied into each new release before `next build`
  and updated after the build. The production `.next` output itself is still built separately
  for every release.

`npm run db:generate` and `npm run build` still run on every deployment. Prisma generation is
kept because it must match the checked-out schema; the Next.js production bundle must be built
for the new release. The script also carries forward previous hashed static assets to reduce
browser chunk-not-found errors during a release transition.

These caches are performance optimizations only. They are safe to delete if they become
corrupt; the next deployment recreates them, but may take longer. Do not delete the active
release's `node_modules` or edit files inside `shared/dependencies/` manually.

Optional controls:

```bash
RUN_MIGRATIONS=1 bash deploy-zero-downtime.sh
DRAIN_SECONDS=60 bash deploy-zero-downtime.sh
HEALTH_TIMEOUT=180 bash deploy-zero-downtime.sh
```

Only set `RUN_MIGRATIONS=1` after reviewing the migrations and ensuring a database backup.
