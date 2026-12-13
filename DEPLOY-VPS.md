# Panduan Deploy Portal CPNS (`portalcpns.com`) di VPS

Panduan lengkap setup PostgreSQL, domain `portalcpns.com` (HTTPS otomatis), deploy otomatis via GitHub Actions, akun Admin/Editor, serta integrasi Google OAuth & Google Search Console.

---

## 1. Setup PostgreSQL di VPS (Ubuntu / Debian)

```bash
sudo apt-get update && sudo apt-get install -y postgresql postgresql-contrib
sudo systemctl enable --now postgresql

# Buat user & database PostgreSQL
sudo -u postgres psql -c "CREATE USER portalcpns WITH PASSWORD 'GANTI_PASSWORD_KUAT';"
sudo -u postgres psql -c "CREATE DATABASE portalcpns OWNER portalcpns;"
```

---

## 2. Konfigurasi `.env.local` di VPS (`~/formasi/.env.local`)

```env
BLOB_READ_WRITE_TOKEN=
REVALIDATE_SECRET=<hasil openssl rand -hex 32>
CRON_SECRET=<hasil openssl rand -hex 32>
NEXT_PUBLIC_SITE_URL=https://portalcpns.com
NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=<kode-GSC-anda>
NEXT_PUBLIC_CONTACT_URL=mailto:info@teknalogi.id
EVENT_FILTER=Seleksi CASN Nasional 2026
NEXT_PUBLIC_SELEKSI_LABEL=CASN Nasional 2026

DATABASE_URL=postgresql://portalcpns:GANTI_PASSWORD_KUAT@127.0.0.1:5432/portalcpns

# Isi setelah setup Google Cloud Console (Langkah 5)
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# Pembayaran: kosongkan PAYMENT_PROVIDER agar BorderPay aktif begitu key terisi
PAYMENT_PROVIDER=
BORDERPAY_API_KEY=<bp_live_...>
BORDERPAY_WEBHOOK_TOKEN=<token webhook dari dashboard BorderPay>
BORDERPAY_WEBHOOK_SECRET=<bila tersedia>
```

Dorong skema database & seed data awal + akun staf:

```bash
cd ~/formasi
set -a && source .env.local && set +a

# 1. Buat seluruh tabel PostgreSQL
pnpm db:push

# 2. Seed bank soal, paket tryout, dan produk
pnpm db:seed

# 3. Buat/perbarui akun Admin & Editor
STAFF_ADMIN_EMAIL="info@teknalogi.id" \
STAFF_ADMIN_PASSWORD="<password-admin>" \
STAFF_ADMIN_NAME="Admin Teknalogi" \
STAFF_EDITOR_EMAIL="luthfafi@gmail.com" \
STAFF_EDITOR_PASSWORD="<password-editor>" \
STAFF_EDITOR_NAME="Luthfi Editor" \
pnpm db:seed-staff
```

---

## 3. Ganti Domain ke `portalcpns.com` (DNS + Caddy HTTPS Otomatis)

### A. Pengaturan DNS Domain `portalcpns.com`
Di panel DNS (Cloudflare / registrar):
- **A record** `@` → `<IP_PUBLIC_VPS>`
- **A record** `www` → `<IP_PUBLIC_VPS>`

### B. Reverse Proxy HTTPS (Caddy)
Edit `/etc/caddy/Caddyfile`:

```caddy
www.portalcpns.com {
    redir https://portalcpns.com{uri} permanent
}

portalcpns.com {
    encode zstd gzip
    reverse_proxy 127.0.0.1:3000
}
```

Reload Caddy:

```bash
sudo systemctl reload caddy
```

---

## 4. Deploy Otomatis (GitHub Actions → VPS)

Workflow `.github/workflows/deploy-vps.yml` sudah aktif otomatis setiap `git push origin main`:
1. Menjalankan `pnpm install`, `next typegen`, `pnpm lint`, dan `pnpm test`.
2. SSH ke VPS, `git pull`, `pnpm db:ensure` bila `DATABASE_URL` aktif, `pnpm sync`, lalu `scripts/deploy-build.sh`.

`db:ensure` hanya menambah kolom/tabel dan menghentikan deploy bila skema masih tertinggal. Untuk perubahan skema lain, cadangkan database lalu jalankan `pnpm db:push` manual dan baca perubahannya sebelum menyetujui.

`deploy-build.sh` membangun ke `.next-build` sementara situs lama tetap jalan, menukarnya, lalu kembali ke build lama bila versi baru tidak merespons. Bila RAM tersedia di bawah 2 GB (ubah lewat `MIN_BUILD_MB`), situs dimatikan dulu selama build.

Pastikan 3 secrets ini terpasang di **GitHub → Settings → Secrets and variables → Actions**:
- `VPS_HOST`
- `VPS_USER`
- `VPS_SSH_KEY`

---

## 5. Panduan Setup Google (OAuth Login & Search Console)

### A. Google OAuth 2.0 (Login / Daftar dengan Google)
1. Buka [Google Cloud Console](https://console.cloud.google.com/) → buat/pilih project **Portal CPNS**.
2. Masuk ke **APIs & Services → OAuth consent screen**:
   - Pilih **External**, isi App Name `Portal CPNS`, User support email `info@teknalogi.id`, Authorized domain `portalcpns.com`.
3. Masuk ke **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - Application type: **Web application**
   - Authorized JavaScript origins: `https://portalcpns.com`
   - Authorized redirect URIs: `https://portalcpns.com/api/auth/google/callback`
4. Salin **Client ID** dan **Client Secret** ke `.env.local` di VPS:
   ```env
   GOOGLE_CLIENT_ID=...apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=GOCSPX-...
   ```
5. Restart PM2: `pm2 restart formasi --update-env`.

### B. Google Search Console (SEO Indexing)
1. Buka [Google Search Console](https://search.google.com/search-console) → **Add Property** → pilih **URL prefix** `https://portalcpns.com`.
2. Pilih metode verifikasi **HTML tag**, salin nilai `content="..."` lalu masukkan ke `.env.local`:
   ```env
   NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=<nilai-content>
   ```
3. Rebuild & restart (`bash scripts/deploy-build.sh`), lalu klik **Verify** di Google Search Console.
4. Masuk ke menu **Sitemaps**, submit: `https://portalcpns.com/sitemap.xml`.
