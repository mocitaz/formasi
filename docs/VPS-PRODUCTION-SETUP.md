# Panduan Setup Produksi VPS — Formasi 2.0 (PostgreSQL, OAuth, Payment & Scale)

Panduan singkat ini digunakan saat kamu siap mengaktifkan PostgreSQL, Google OAuth, dan Payment Gateway produksi di VPS Lighthouse.

## 1. Install & Siapkan PostgreSQL di VPS (Ubuntu)
```bash
sudo apt update && sudo apt install -y postgresql postgresql-contrib
sudo -u postgres psql -c "CREATE USER formasi WITH PASSWORD 'GANTI_PASSWORD_KUAT';"
sudo -u postgres psql -c "CREATE DATABASE formasi OWNER formasi;"
```

## 2. Tambahkan Variabel ke `~/formasi/.env.local`
```env
DATABASE_URL=postgresql://formasi:GANTI_PASSWORD_KUAT@127.0.0.1:5432/formasi
NEXT_PUBLIC_SITE_URL=https://formasi.web.id

# Opsional: Google OAuth 2.0 (Authorized redirect URI: https://formasi.web.id/api/auth/google/callback)
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# Payment Provider: sandbox | midtrans | xendit
PAYMENT_PROVIDER=sandbox
MIDTRANS_SERVER_KEY=
MIDTRANS_IS_PRODUCTION=1
XENDIT_SECRET_KEY=
XENDIT_CALLBACK_TOKEN=
```

## 3. Push Skema & Seed Bank Soal Starter
```bash
cd ~/formasi
pnpm db:push
pnpm db:seed
```

## 4. Promosikan Akun Pertama Menjadi `ADMIN`
Setelah mendaftar di `https://formasi.web.id/daftar`, jalankan sekali:
```bash
sudo -u postgres psql -d formasi -c "UPDATE users SET role = 'ADMIN' WHERE email = 'email-admin-kamu@gmail.com';"
```

## 5. Webhook Payment Produksi
Arahkan webhook Midtrans atau Xendit ke:
- `https://formasi.web.id/api/webhooks/payment`
