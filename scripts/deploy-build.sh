#!/usr/bin/env bash
# Build ke .next-build lalu tukar dengan .next. Situs lama tetap melayani pengunjung selama build,
# dan dikembalikan otomatis bila versi baru gagal menyala.
set -euo pipefail
cd "$(dirname "$0")/.."

APP="${PM2_APP:-formasi}"
URL="${HEALTH_URL:-http://127.0.0.1:3000/api/formasi?limit=1}"
# Build butuh sampai ±1,5 GB. Di bawah batas ini, lebih aman mematikan situs dulu daripada kena OOM.
MIN_MB="${MIN_BUILD_MB:-2000}"

avail_mb() { awk '/MemAvailable/ {print int($2/1024)}' /proc/meminfo 2>/dev/null || echo 0; }

sehat() {
  for _ in $(seq 1 20); do
    curl -fsS "$URL" >/dev/null 2>&1 && return 0
    sleep 1
  done
  return 1
}

STOPPED=0
pulihkan() { if [ "$STOPPED" = 1 ]; then pm2 start "$APP" --update-env || true; fi; }
trap pulihkan ERR

MB="$(avail_mb)"
if [ "${MB:-0}" -lt "$MIN_MB" ]; then
  echo "RAM tersedia ${MB:-0} MB (< ${MIN_MB} MB): situs dimatikan sementara selama build."
  pm2 stop "$APP" || true
  STOPPED=1
fi

rm -rf .next-build
SKIP_BUILD_CHECKS=1 NEXT_DIST_DIR=.next-build NODE_OPTIONS="--max-old-space-size=1024" pnpm build

# Aset build sebelumnya ikut disimpan agar tab/CDN yang masih memegang HTML lama tidak kena 404.
# Yang lebih tua dari 14 hari dibuang.
if [ -d .next/static ]; then
  find .next/static -type f -mtime -14 -print0 | while IFS= read -r -d '' f; do
    t=".next-build/static/${f#.next/static/}"
    if [ ! -e "$t" ]; then mkdir -p "$(dirname "$t")"; cp -p "$f" "$t"; fi
  done
fi

# Tukar .next secara atomik sebelum reload/restart agar jendela 502 seminimal mungkin
rm -rf .next-old
if [ -d .next ]; then mv .next .next-old; fi
mv .next-build .next

if [ "$STOPPED" = 1 ]; then
  pm2 start "$APP" --update-env
  STOPPED=0
else
  if ! pm2 reload "$APP" --update-env 2>/dev/null; then
    pm2 restart "$APP" --update-env
  fi
fi

if ! sehat; then
  echo "Versi baru tidak merespons, kembali ke build sebelumnya." >&2
  if [ -d .next-old ]; then
    pm2 stop "$APP" || true
    rm -rf .next-failed
    mv .next .next-failed
    mv .next-old .next
    pm2 start "$APP" --update-env
  fi
  exit 1
fi
rm -rf .next-old .next-failed
echo "Build baru aktif."
