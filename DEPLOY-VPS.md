# Panduan Deploy Formasi di VPS (Ubuntu / Debian)

Di VPS, Formasi **tidak membutuhkan database maupun Vercel Blob** — semua data hasil sinkronisasi otomatis tersimpan di folder lokal `.data/` (jauh lebih cepat dan gratis).

---

## Persiapan Awal di VPS

```bash
# Install Node.js 22 + pnpm + git (Ubuntu/Debian)
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs git
sudo corepack enable && sudo corepack prepare pnpm@10 --activate

# Clone repo
git clone https://github.com/mocitaz/formasi.git /var/www/formasi
cd /var/www/formasi
pnpm install --frozen-lockfile
```

Buat file `.env.local`:

```bash
cp .env.example .env.local
nano .env.local
```

Isi minimal untuk VPS (biarkan `BLOB_READ_WRITE_TOKEN` **kosong** agar memakai folder lokal `.data/`):

```env
BLOB_READ_WRITE_TOKEN=
REVALIDATE_SECRET=<hasil openssl rand -hex 32>
CRON_SECRET=<hasil openssl rand -hex 32>
NEXT_PUBLIC_SITE_URL=https://domain-anda.com
EVENT_FILTER=Seleksi CASN Nasional 2026
NEXT_PUBLIC_SELEKSI_LABEL=CASN Nasional 2026
```

---

## Opsi A: Node.js + PM2 (Paling Ringan, Rekomendasi untuk VPS 1–2 GB RAM)

```bash
cd /var/www/formasi

# 1. Tarik data awal + 24 logo instansi ke .data/
pnpm sync

# 2. Build produksi
pnpm build

# 3. Jalankan dengan PM2
sudo npm install -g pm2
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup
```

### Cron Sync Otomatis Tiap Jam di VPS

Jalankan `crontab -e` lalu tambahkan baris ini (berjalan tiap jam di menit ke-5, otomatis menarik data BKN, mengunduh logo, menyegarkan cache Next.js via `/api/revalidate`, dan memverifikasi):

```cron
5 * * * * cd /var/www/formasi && /usr/bin/env pnpm sync >> /var/log/formasi-sync.log 2>&1 && sleep 5 && /usr/bin/env pnpm verify -- --site=http://127.0.0.1:3000 >> /var/log/formasi-sync.log 2>&1
```

### Update Kode di VPS

```bash
cd /var/www/formasi
git pull origin main
pnpm install --frozen-lockfile
pnpm build
pm2 restart formasi
```

---

## Opsi B: Docker Compose

```bash
cd /var/www/formasi
# Jalankan sync pertama kali di host (atau via container) agar .data/ terisi
pnpm install --frozen-lockfile && pnpm sync

# Build & jalankan container
docker compose up -d --build
```

Data tetap persisten di `./.data` karena di-mount sebagai volume ke `/app/.data`.

---

## Reverse Proxy HTTPS (Caddy — SSL Otomatis)

```bash
sudo apt-get install -y caddy
```

Edit `/etc/caddy/Caddyfile`:

```caddy
domain-anda.com {
    encode zstd gzip
    reverse_proxy 127.0.0.1:3000
}
```

Lalu reload:

```bash
sudo systemctl reload caddy
```

## Verifikasi Akhir

```bash
pnpm verify -- --site=https://domain-anda.com
```
