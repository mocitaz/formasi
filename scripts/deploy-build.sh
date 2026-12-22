#!/usr/bin/env bash
# Dipanggil dari root repo melalui SSH dengan skrip dari SHA yang sudah diuji.
set -euo pipefail
export PATH="$HOME/.local/bin:$PATH"
APP="${PM2_APP:-formasi}"
URL="${HEALTH_URL:-http://127.0.0.1:3000/api/formasi?limit=1}"
MIN_MB="${MIN_BUILD_MB:-2000}"
STOPPED=0
SWAPPING=0
SUCCESS=0

fail() { echo "$*" >&2; exit 1; }
pm() { pm2 "$@" 9>&-; }
stop_app() {
  if [[ "$STOPPED" == 0 ]]; then
    pm stop "$APP" || return 1
    STOPPED=1
  fi
}

# Jangan sentuh file lokal saat server punya perubahan atau main sudah bergerak.
check_source() {
  [[ "$(git rev-parse HEAD)" == "$OLD" ]] || fail "HEAD VPS berubah saat deploy."
  local changes
  changes="$(git status --porcelain --untracked-files=normal)"
  [[ -z "$changes" ]] || fail "Ada perubahan lokal di VPS. Deploy dibatalkan tanpa menimpanya."
  if [[ "$CI_RELEASE" == 1 ]]; then
    timeout 60 git fetch --no-tags origin refs/heads/main
    [[ "$(git rev-parse FETCH_HEAD)" == "$SHA" ]] || fail "SHA yang diuji bukan lagi ujung main."
    git merge-base --is-ancestor "$OLD" "$SHA" || fail "Rilis bukan kelanjutan versi VPS."
  fi
}

restore() {
  if [[ "$SWAPPING" == 1 ]]; then
    stop_app || return 1
    local part
    for part in .next node_modules; do
      if [[ -d "$WORK/old/$part" ]]; then
        if [[ -d "$part" ]]; then mv "$part" "$WORK/failed/$part" || return 1; fi
        mv "$WORK/old/$part" "$part" || return 1
      fi
    done
    if [[ "$(git rev-parse HEAD)" != "$OLD" ]]; then
      if [[ -n "$BRANCH" ]]; then
        git checkout --no-overwrite-ignore "$BRANCH" || return 1
      else
        git checkout --no-overwrite-ignore --detach "$OLD" || return 1
      fi
      [[ "$(git rev-parse HEAD)" == "$OLD" ]] || return 1
    fi
  fi
  if [[ "$STOPPED" == 1 ]]; then
    pm start "$APP" --update-env || return 1
    # Rilis lama sebelum /api/version tersedia tetap dapat dipulihkan.
    local attempt
    for attempt in {1..15}; do
      curl -fsS --max-time 3 "$URL" >/dev/null 2>&1 && return 0
      sleep 1
    done
    return 1
  fi
}

cleanup() {
  local status=$?
  trap - EXIT HUP INT TERM
  if [[ "$SUCCESS" != 1 ]]; then
    if ! restore; then
      echo "Pemulihan belum terverifikasi. Pertahankan direktori $WORK untuk pemeriksaan." >&2
      exit 1
    fi
    echo "Rilis gagal. Versi sebelumnya dipertahankan." >&2
  fi
  rm -rf -- "$WORK"
  exit "$status"
}

deploy() {
  [[ "$#" -le 1 ]] || fail "Gunakan deploy-build.sh [SHA]"
  [[ -d .git && -d node_modules && -f .next/BUILD_ID ]] || fail "Jalankan dari root instalasi VPS yang sudah aktif."
  exec 9>.git/formasi-deploy.lock
  flock -n 9 || fail "Deploy atau sinkronisasi VPS masih berlangsung."
  OLD="$(git rev-parse HEAD)"
  BRANCH="$(git branch --show-current)"
  SHA="${1-$OLD}"
  CI_RELEASE=$#
  [[ "$SHA" =~ ^[0-9a-f]{40}$ ]] || fail "SHA rilis tidak valid."
  [[ "$MIN_MB" =~ ^[0-9]+$ ]] || fail "MIN_BUILD_MB tidak valid."
  check_source
  WORK="$(mktemp -d "${PWD%/*}/.formasi-release.XXXXXXXX")"
  trap cleanup EXIT
  trap 'exit 130' INT
  trap 'exit 143' TERM HUP
  mkdir "$WORK"/{new,old,failed}
  git archive "$SHA" | tar -x -C "$WORK/new"
  mkdir -p .data
  ln -s "$PWD/.data" "$WORK/new/.data"
  local envfile
  for envfile in .env .env.local .env.production.local; do
    if [[ -f "$envfile" ]]; then ln -s "$PWD/$envfile" "$WORK/new/$envfile"; fi
  done

  (
    cd "$WORK/new"
    pnpm install --frozen-lockfile
    # Gunakan parser env Node. Jangan mengeksekusi isi .env.local sebagai kode shell.
    node -e '
      for (const file of [".env.production.local", ".env.local", ".env"]) {
        if (require("node:fs").existsSync(file)) process.loadEnvFile(file);
      }
      if (process.env.DATABASE_URL?.trim()) {
        require("node:child_process").execFileSync("pnpm", ["db:ensure"], {stdio:"inherit"});
      }
    '
  )
  local available
  available="$(awk '/MemAvailable/ {print int($2/1024)}' /proc/meminfo 2>/dev/null || echo 0)"
  if [[ "${available:-0}" -lt "$MIN_MB" ]]; then
    echo "RAM tersedia ${available:-0} MB. Hentikan PM2 sementara untuk build."
    stop_app
  fi
  local build
  local nonce
  nonce="$(node -p 'crypto.randomUUID()')"
  build="$SHA-$nonce"
  # Build yang macet harus gagal agar trap memulihkan rilis lama, bukan membiarkan PM2 mati.
  (
    cd "$WORK/new"
    FORMASI_RELEASE_ID="$build" NEXT_DIST_DIR=.next SKIP_BUILD_CHECKS="$CI_RELEASE" \
      NODE_OPTIONS="--max-old-space-size=1024" timeout -k 30 600 pnpm build
  )
  [[ "$(cat "$WORK/new/.next/BUILD_ID")" == "$build" ]] || fail "BUILD_ID tidak cocok dengan SHA yang diuji."

  # Pertahankan URL aset tab lama tanpa menduplikasi byte pada filesystem yang sama.
  if [[ -d .next/static ]]; then
    find .next/static -type f -mtime -14 -print0 | while IFS= read -r -d '' file; do
      dest="$WORK/new/$file"
      if [[ ! -e "$dest" ]]; then
        mkdir -p "$(dirname "$dest")"
        ln "$file" "$dest" || cp -p "$file" "$dest"
      fi
    done
  fi
  check_source
  stop_app
  SWAPPING=1
  if [[ "$OLD" != "$SHA" ]]; then git checkout --no-overwrite-ignore --detach "$SHA"; fi
  [[ "$(git rev-parse HEAD)" == "$SHA" ]] || fail "Checkout VPS tidak sesuai."
  local part
  for part in node_modules .next; do
    mv "$part" "$WORK/old/$part"
    mv "$WORK/new/$part" "$part"
  done
  STOPPED=0
  pm start "$APP" --update-env
  node scripts/deploy-smoke.mjs "$URL" "$SHA" "$build"
  SUCCESS=1
  echo "Aktif dan terverifikasi: $build"
}

deploy "$@" </dev/null
