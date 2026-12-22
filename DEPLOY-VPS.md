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

### Alur rilis

Push ke `main` atau pemicu manual dari `main` menjalankan `.github/workflows/deploy-vps.yml`. Workflow ini memakai kembali `ci.yml` yang juga dijalankan pada pull request. CI memeriksa SHA checkout, bank soal mode ketat, sintaks skrip, typegen, lint, skema PostgreSQL uji, seluruh tes, dan build produksi. Hanya SHA yang lulus yang diteruskan ke SSH. Build CI dan VPS dibuat terpisah dari sumber yang sama karena konfigurasi dan data lokalnya berbeda.

VPS memakai Node.js 22, pnpm 10, Git, Bash, util-linux (`flock`), coreutils (`timeout`), tar, curl, dan PM2. Skrip pembaruan mengasumsikan instalasi aktif di `~/formasi`, proses PM2 bernama `formasi`, dan build `.next/BUILD_ID` yang dapat dipulihkan. Pada instalasi awal, siapkan skema dan isi data BKN dengan `pnpm sync`, kemudian jalankan `pnpm build` dan `pm2 start ecosystem.config.cjs` dari direktori aplikasi sebelum mengaktifkan pembaruan otomatis.

1. VPS mengambil referensi `main` dan memeriksa SHA sebelum persiapan serta sebelum pergantian versi. Deploy berhenti bila checkout kotor, SHA sudah tertinggal, atau rilis bukan kelanjutan HEAD VPS. Jangan bersihkan perubahan lokal secara paksa. Periksa dan selamatkan perubahan tersebut dahulu.
2. Skrip mengekstrak commit yang diuji ke `.next-release.*/new`, memakai volume `.data` dan file lingkungan yang sama melalui symlink, lalu memasang dependensi dengan lockfile beku. Sediakan ruang untuk build lama dan baru. Jika `DATABASE_URL` aktif, hanya `pnpm db:ensure` yang dijalankan. Seed awal, perubahan skema destruktif, dan sinkronisasi paksa tidak dijalankan saat rilis. Cadangkan PostgreSQL dan `.data` sebelum perubahan skema.
3. Batas heap Node untuk build adalah 1.024 MiB dan batas waktunya 10 menit. Build yang melewati batas dihentikan, lalu rilis lama dipulihkan. Bila RAM tersedia di bawah `MIN_BUILD_MB` (bawaan 2.000), PM2 dihentikan selama build agar VPS tidak kehabisan memori. Jika RAM mencukupi, PM2 hanya dihentikan saat pergantian. Aset statis dari 14 hari terakhir tetap tersedia bagi tab lama.
4. Saat aktivasi, VPS memakai checkout terpisah dari cabang lokal (`detached HEAD`) pada SHA teruji. Skrip menukar dependensi dan build, menyalakan PM2, lalu mencocokkan SHA serta ID build unik pada `/api/version` dengan `.next/BUILD_ID`. Pemeriksaan HTTP juga memastikan API formasi berisi data, halaman utama, pencarian, masuk, tryout, dan paket dapat dimuat, serta permintaan anonim untuk mulai tryout dan checkout ditolak tanpa membuat transaksi.
5. Jika aktivasi atau pemeriksaan gagal, skrip mengembalikan checkout, dependensi, dan build sebelumnya, lalu memeriksa respons aplikasi. Rollback tidak memutar balik transaksi atau perubahan skema aditif. Bila pemulihan belum terverifikasi, pertahankan folder sementara yang tercantum pada log sampai pemeriksaan selesai.

Periksa ulang rilis tanpa mengganti kode dengan perintah berikut.

```bash
cd ~/formasi
node scripts/deploy-smoke.mjs 'http://127.0.0.1:3000/api/formasi?limit=1' "$(git rev-parse HEAD)" "$(cat .next/BUILD_ID)"
```

Untuk membangun ulang revisi aktif secara manual, jalankan `bash scripts/deploy-build.sh` tanpa argumen dari root proyek. Perintah ini tidak mengambil revisi baru dan tetap menjalankan pemeriksaan build Next.js. Gunakan workflow dari `main` untuk rilis baru.

### Jadwal sinkronisasi

Pertahankan satu cron VPS per jam yang menjalankan `cd ~/formasi && pnpm sync`. Jika sudah ada, tidak perlu menambahkan cron kedua. Setelah deploy pertama, CLI Linux memakai lock bersama di `.git/formasi-deploy.lock`. Ketika deploy sedang berjalan, sinkronisasi melewatkan satu jadwal. Jika sinkronisasi sudah berjalan, deploy berhenti sebelum mengganti berkas dan dapat dijalankan ulang dari Actions setelahnya. Saat migrasi pertama, tunggu proses lama selesai lebih dulu.

Untuk VPS dengan penyimpanan lokal, biarkan variabel Actions `BKN_SYNC_TARGET` kosong atau isi `vps`. Workflow sinkronisasi GitHub hanya aktif dengan nilai `blob` dan token Blob, untuk instalasi yang memang membaca Vercel Blob. Hindari penjadwal ganda untuk penyimpanan yang sama.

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

## Arsip versi soal tryout

Sebelum rilis pertama fitur ini, cadangkan PostgreSQL dan pertahankan aset gambar lama. Alur deploy yang ada menjalankan `pnpm db:ensure` sebelum build. Perubahan skema bersifat aditif dan dapat dijalankan ulang. Tidak diperlukan penghitungan ulang nilai atau penyalinan seluruh riwayat.

- `app_question_versions` menyimpan isi tiap versi soal, termasuk opsi, skor, pembahasan dan URL gambar. Pertahankan berkas gambar pada URL lama saat mengganti ilustrasi.
- `app_question_sets` memetakan ID soal ke versi. Peserta dengan materi sama memakai set yang sama. Perubahan satu soal akan menambah satu versi soal dan satu pemetaan saat sesi baru dimulai.
- `app_exam_sessions.question_set_id` menunjuk set, sedangkan `question_ids` menyimpan urutan peserta. `app_attempts.exam_session_id` menghubungkan hasil ke sesi tersebut. Sertakan keempat tabel dalam cadangan dan pemulihan. Sesi yang sudah selesai masih dibutuhkan untuk riwayat.
- Sesi lama yang belum selesai memakai versi tersedia saat pertama kali dilanjutkan, diperiksa dalam mode belajar, atau dikumpulkan setelah migrasi. Jadwalkan rilis awal saat sesi aktif sedikit. Bila memungkinkan, selesaikan sesi lama sebelum mengubah konten. Jika ada ID yang hilang, pulihkan soal terlebih dahulu. Sistem menahan penilaian agar jumlah soal tidak berkurang diam-diam.
- `data/soal-diganti.json` menyimpan isi asli 40 soal yang diganti total dengan ID tetap. Sesi dan hasil tanpa versi memakai isi tersebut. Jangan hapus berkas ini.
- Untuk hasil sebelum migrasi, skor tersimpan tetap digunakan. Versi asli tidak bisa direkonstruksi hanya dari ID. Rapor menandai pembahasan yang memakai bank saat ini dan menyembunyikan soal yang skornya bertentangan dengan jawaban tersimpan.
- Jika arsip sesi berversi hilang, pulihkan dari cadangan. Sistem tidak mengganti arsip itu dengan konten bank terbaru. Rollback aplikasi ke versi sebelum fitur ini akan mengabaikan arsip, jadi hindari menerima pengumpulan ujian berversi melalui aplikasi lama.

## Pemulihan sesi dan pengumpulan CAT

`pnpm db:ensure` menambahkan `draft` (JSONB, boleh kosong) dan `draft_revision` (integer, awal 0) pada `app_exam_sessions`. Tidak ada proses latar atau cron baru. Sesi lama dapat dilanjutkan dari draf perangkat. Cadangkan tabel sesi bersama tabel hasil dan arsip soal.

- Browser menyimpan pilihan, tanda ragu, opsi dicoret, posisi, jalur dan instansi di perangkat. Selama halaman aktif, browser memeriksa perubahan tiap 30 detik. Koneksi yang pulih dan halaman yang disembunyikan juga memicu upaya sinkronisasi. Pertambahan waktu per soal saja tidak memicu pengiriman ulang.
- Satu draf per sesi diperbarui melalui `POST /api/tryout/draft`. Draf lama yang datang terlambat menerima HTTP 409 beserta revisi terkini milik peserta. Perubahan pilihan pada soal berbeda digabungkan. Untuk pilihan yang bertentangan pada soal yang sama, peserta memilih versi perangkat atau server.
- Setelah koneksi terputus, lanjutkan di browser dan akun yang sama untuk memakai perubahan yang belum tersinkron. Jangan hapus data situs. Perangkat lain hanya menerima draf terakhir yang sudah sampai ke server. Membuka kembali halaman memerlukan internet. Waktu tetap mengikuti server.
- Pengumpulan pertama menyimpan hasil dan mengosongkan draf server dalam satu transaksi. Permintaan ulang untuk sesi yang sama mengembalikan hasil tersebut tanpa menambah percobaan atau mengirim ulang email. Jika konfirmasi terputus, halaman yang masih terbuka mencoba lagi dengan jeda hingga 60 detik. Draf di perangkat baru dibersihkan setelah konfirmasi.

## Rekonsiliasi pembayaran dan snapshot pesanan

Cadangkan PostgreSQL sebelum rilis. Jalankan `pnpm db:ensure` sebelum proses baru menerima transaksi. Migrasi menambahkan kolom pada `app_orders` dan indeks tanpa menulis ulang nilai, status, atau waktu pembayaran lama. Untuk memeriksa kesiapan indeks unik, jalankan kueri baca berikut.

```sql
SELECT app_order_id, count(*) AS jumlah
FROM user_entitlements
WHERE app_order_id IS NOT NULL
GROUP BY app_order_id
HAVING count(*) > 1;
```

Jika ada hasil, pembuatan indeks unik akan gagal. Tinjau bukti transaksi dan riwayat akses untuk tiap ID sebelum melanjutkan. Jangan hapus akses secara massal. Baris lama dengan `app_order_id` kosong tetap diizinkan.

Pesanan baru menyimpan ID pembeli, penyedia, rincian produk termasuk durasi, harga, kredit upgrade dan voucher saat checkout. Total termasuk biaya gateway tersimpan terpisah di data pembayaran. Dua pembelian sah tetap menyambung masa aktif sesuai aturan tier. Konfirmasi ulang untuk kode yang sama tidak menambah hari atau pemakaian voucher.

### Pemeriksaan otomatis

Pada server Node.js produksi dengan PostgreSQL, setiap proses memeriksa antrean sekali per menit setelah siklus sebelumnya selesai. Maksimal delapan pesanan diklaim per siklus dengan `SKIP LOCKED`. Klaim dilepas setelah dua menit jika proses berhenti. Permintaan gateway diproses bergiliran dengan batas lima detik per permintaan. Tidak perlu cron tambahan. Atur `PAYMENT_RECONCILIATION=off` lalu restart untuk mematikan pekerja latar. Webhook dan pemeriksaan manual tetap berjalan.

Pesanan BorderPay baru mulai diperiksa setelah dua menit. Jeda berikutnya 5, 30, lalu 180 menit sesuai umur dan status pesanan. Siklus terakhir setelah 72 jam menghentikan percobaan dan menandai pesanan yang masih menunggu. Webhook terverifikasi tetap dapat menyelesaikan pembayaran terlambat. Midtrans dan Xendit mengandalkan webhook. Mode berkas lokal tidak menjalankan antrean.

### Tindak lanjut admin

- Buka menu pesanan dan pilih **Perlu ditinjau**. **Cek pembayaran** meminta status BorderPay. Cocokkan referensi dan nominal dengan bukti gateway sebelum mengambil keputusan manual. Jangan membuat pesanan pengganti jika uang sudah masuk.
- Bila pembeli tidak ditemukan, pembayaran tetap tercatat lunas. Setelah akun asli dipulihkan dengan ID yang sama, pilih **Coba aktivasi** atau tunggu percobaan berikutnya. Alamat email yang dipakai ulang tidak memindahkan akses pesanan baru.
- Pembatalan admin menghentikan aktivasi otomatis. Jika uang tetap masuk setelahnya, log audit mencatat `PAYMENT_AFTER_CANCEL`. Pelunasan untuk pesanan lama yang sudah batal masuk ke **Perlu ditinjau**. Jika akses pesanan lunas tidak dapat dihubungkan secara pasti, pembatalan ditolak dan perubahan dibatalkan. Periksa tautan akses dan bukti transaksi secara manual.
- Pesanan sebelum migrasi tidak masuk antrean otomatis. Pemeriksaan manual menggunakan penyedia aktif bila penyedia lama tidak tercatat. Pesanan lama tanpa snapshot memakai data pesanan yang tersedia, email pembeli, serta durasi katalog atau nilai bawaan tier saat diaktifkan. Durasi asli yang tidak pernah tersimpan tidak dapat direkonstruksi. Pesanan lama yang sudah lunas tidak otomatis diberi akses ulang.

## Panel admin dan kueri daftar

Ringkasan mengambil statistik, enam pesanan, dan enam hasil terbaru tanpa jawaban peserta. Editor hanya menerima ringkasan konten. Metode gateway diambil ketika tab harga dibuka. Tab bank soal, pengguna dan pesanan memakai 25 baris per halaman. Filter tanggal pesanan memakai tanggal pembuatan dalam WIB, termasuk hari terakhir. Ekspor CSV tetap mencakup seluruh pesanan.

Cache trafik berlaku satu menit per proses. Analisis soal memakai 2.000 sesi terakhir, dibaca dalam kelompok 200 baris pada transaksi baca-saja agar sampelnya konsisten. Hanya sesi ujian yang memiliki jawaban ikut dihitung. Hasil agregat disimpan lima menit per proses. Ketika cache kosong, server dapat menyiapkannya setelah ringkasan admin terkirim. Jika tab analisis dibuka lebih dulu, tab tersebut menunggu hasilnya. Tidak ada cron atau layanan baru.

Jalankan `pnpm db:ensure` melalui alur deploy biasa. Tiga indeks tambahan mengurutkan pengguna, pesanan, dan hasil ujian berdasarkan waktu dan ID. Pembuatan pertama bisa menahan penulisan pada tabel terkait selama indeks dibuat. Untuk tabel besar, jadwalkan saat sepi atau buat indeks berikut lebih dulu satu per satu di luar transaksi, setelah mencadangkan database.

```sql
CREATE INDEX CONCURRENTLY IF NOT EXISTS users_admin_recent_idx ON users (created_at, id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS app_orders_admin_recent_idx ON app_orders (created_at, id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS app_attempts_admin_recent_idx ON app_attempts (submitted_at, id);
```

Perubahan panel ini tidak memerlukan penulisan ulang transaksi, jawaban, maupun akun. Gunakan database kosong khusus pengujian untuk `TEST_DATABASE_URL`. Tes integrasi menulis data sintetis dan membandingkan ukuran JSON ringkasan dengan ukuran daftar soal yang dulu dikirim saat panel dibuka.

## Analitik konversi (PostgreSQL)

Sebelum menjalankan versi baru, pastikan cadangan tersedia lalu jalankan `pnpm db:ensure`. Perubahan untuk analitik menambah tabel `app_conversion_events`, kolom opsional `app_exam_sessions.free_user_id` dan indeks. Perintah ini bisa diulang. Riwayat tidak diisi ulang. Jika kembali ke versi aplikasi sebelumnya, biarkan tabel, kolom, dan indeks tetap ada.

Pada tabel besar, pembuatan indeks biasa dapat menahan penulisan. Untuk instalasi yang sudah memiliki tabel dan kolom berikut, buat indeks ini satu per satu di luar transaksi saat trafik rendah sebelum menjalankan `db:ensure`.

```sql
CREATE INDEX CONCURRENTLY IF NOT EXISTS app_pv_first_touch_idx ON app_page_views (visitor_hash, created_at);
CREATE INDEX CONCURRENTLY IF NOT EXISTS app_exam_started_idx ON app_exam_sessions (started_at);
CREATE INDEX CONCURRENTLY IF NOT EXISTS app_attempts_session_idx ON app_attempts (exam_session_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS app_orders_paid_at_idx ON app_orders (paid_at);
```

### Membaca laporan di panel admin

- Funnel mengikuti urutan dalam periode terpilih. Tahap pratinjau menghitung pembukaan halaman detail, termasuk tampilan terbatas sebelum login. Rasio per aktivitas dihitung terpisah agar peserta yang langsung mendaftar tetap tercakup.
- Browser mendapat cookie acak `pcpns_visit` selama 90 hari. Server menggunakan hash untuk menautkan kunjungan. Menghapus cookie atau berganti browser sebelum mendaftar dapat memutus rangkaian. Kunjungan lama tanpa ID stabil tetap tersedia di statistik trafik.
- Pendaftaran menghubungkan kanal kunjungan pertama dengan akun. Sesi gratis baru ditandai saat dimulai. Aktivitas untuk retensi dicatat sekali per akun per hari WIB. D1, D7, dan D30 mengukur kunjungan kembali tepat pada hari tersebut, dengan tanggal kembali selama sejumlah hari terpilih hingga kemarin.
- Pesanan dengan identitas pembeli dihitung ditinggalkan jika belum pernah lunas dan sudah kedaluwarsa, dibatalkan, atau berumur minimal 24 jam. Pembayaran terlambat memperbarui hasil setelah cache laporan diperbarui.
- Pendapatan mengikuti tanggal bayar pesanan berstatus PAID dengan nominal positif. Transaksi uji yang teridentifikasi dikecualikan. Transaksi lama tanpa informasi kanal masuk ke “Tanpa atribusi”. Transaksi lama tanpa penanda uji tidak selalu dapat dibedakan dari pembayaran nyata.
- Mode penyimpanan berkas hanya menyediakan statistik trafik. Laporan konversi menggunakan kueri agregat PostgreSQL dan cache ringkasan 60 detik tanpa layanan atau penjadwal tambahan.

## Peringkat tryout

Perubahan leaderboard hanya menambah indeks parsial pada hasil yang memenuhi syarat. Nilai, jawaban, status kelayakan, dan riwayat peserta tetap tersimpan seperti sebelumnya. Tidak perlu menghitung ulang nilai. Jika semua kriteria termasuk durasi sama, ID hasil menentukan urutan akhir secara konsisten.

Untuk tabel besar, jalankan perintah berikut di luar transaksi saat trafik rendah sebelum `pnpm db:ensure` agar pembuatan indeks tidak menahan penulisan hasil ujian. Pada instalasi kecil cukup jalankan `pnpm db:ensure`.

```sql
CREATE INDEX CONCURRENTLY IF NOT EXISTS app_attempts_rank_idx
ON app_attempts (package_id, passed_pg DESC, score_total DESC, score_tkp DESC,
                 score_tiu DESC, score_twk DESC, duration_sec, id, instansi_slug)
WHERE is_first_attempt;
```

Tab Nasional dan Instansi menampilkan maksimal 50 peserta teratas per kategori ditambah posisi peserta sendiri jika berada di luar daftar. Jumlah peserta mencakup seluruh hasil yang memenuhi syarat di kategori tersebut. Peringkat diperbarui saat hasil diminta dari server, tanpa proses latar belakang.

## Sinkronisasi BKN atomik

Pada penerapan pertama, hentikan sementara jadwal yang masih memakai skrip lama dan tunggu proses lama selesai. Pastikan aplikasi dan proses sinkronisasi menggunakan direktori kerja serta volume `.data/` yang sama. Simpan cadangan sebelum penerapan. Tidak ada migrasi PostgreSQL untuk perubahan ini.

1. Jalankan `pnpm sync` dengan kode baru. Sinkronisasi pertama membuat versi dari sumber yang lolos validasi, termasuk bila hash cocok dengan data format lama. File lama tetap di tempatnya.
2. Periksa `.data/manifest.json`. Nilai `meta.release` menunjuk ke `.data/releases/<id>/`. Cocokkan `meta.rows` dan `meta.totalKuota` dengan respons `/api/formasi?limit=1`. Permintaan `/data/search.json?v=<id>` harus menghasilkan indeks dengan nilai `v` yang sama dengan `meta.hash`.
3. Aktifkan kembali jadwal dengan skrip baru. Gunakan `pnpm sync --force` jika perlu membangun ulang indeks meskipun sumber sama. Untuk menyegarkan halaman ISR dari CLI, siapkan `NEXT_PUBLIC_SITE_URL` dan `REVALIDATE_SECRET` seperti pada konfigurasi VPS.

Jika sumber gagal, status dan log dapat berubah sementara versi aktif tetap sama. Jika penulisan atau verifikasi gagal sebelum aktivasi, manifest sebelumnya tetap berlaku. Jalankan ulang setelah penyebab kegagalan teratasi. Jangan menghapus lock saat proses masih aktif. Pemulihan lock lokal menggunakan PID, jadi jalankan seluruh penulis lokal di host dan ruang PID yang sama. Pembaca boleh berada di proses lain.

Manifest diganti melalui rename pada filesystem yang sama. Setelah publikasi, pembersihan lokal mempertahankan versi aktif, satu versi sebelumnya, dan semua versi yang baru diganti dalam dua jam terakhir. Hanya folder berpenanda `.bkn-release` yang sesuai yang dapat dibersihkan. Sediakan ruang untuk versi yang sedang dibuat. Arsip mentah terkompresi dan file format lama tetap disimpan. Tab yang versinya sudah kedaluwarsa perlu dimuat ulang.

## Penggunaan resource Zoey AI

Untuk konfigurasi PM2 satu proses, batas awal adalah empat chat aktif. Atur `ZOEY_MAX_STREAMS` di lingkungan server bila perlu (bilangan bulat 1–32). Nilai yang kosong atau tidak valid memakai empat. Setiap proses punya batas dan penghitung sendiri. Jika menjalankan beberapa proses, sesuaikan batas tiap proses dengan kapasitas total VPS.

- Ketika penuh, API mengembalikan HTTP 503 dengan `Retry-After: 5` tanpa mengantrekan pekerjaan atau memanggil penyedia AI. Batas permintaan per IP tetap berlaku.
- Setiap panggilan penyedia punya waktu 10 detik untuk menerima header dan 15 detik tanpa data selama streaming. Keseluruhan chat dibatasi 60 detik sejak mendapat slot, termasuk pengambilan konteks, pemanggilan alat, dan model cadangan. Menutup widget atau menghentikan jawaban membatalkan permintaan aktif.
- Cache pencarian berlaku 60 detik, maksimal 128 kombinasi pencarian dan jenjang per versi dataset. Setiap entri menyimpan enam formasi publik teratas, jumlah kecocokan dan kuota. Profil peserta dan hasil evaluasi pribadi tidak masuk cache.
- Panel admin Insight AI Chat menampilkan statistik proses saat halaman dimuat atau tombol Muat Ulang ditekan. Durasi rata-rata dan persentase kegagalan mencakup chat sukses dan gagal, termasuk timeout. Pembatalan dan penolakan saat penuh dihitung terpisah. Token dijumlahkan hanya untuk panggilan yang menyertakan laporan penggunaan. Perhatikan jumlah panggilan yang melapor sebelum membandingkan dengan tagihan.
- Penghitung dan cache di memori direset saat proses dimulai ulang. Riwayat pertanyaan tetap memakai penyimpanan yang sudah ada. Tidak ada migrasi database atau layanan tambahan.
