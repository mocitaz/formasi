# Perubahan Portal CPNS, 13 Desember 2026

Rilis ini mengamankan ujian dan pembayaran, menambah empat fitur untuk pelamar, memperbaiki SEO, dan mengurangi downtime saat deploy.

## Yang perlu dilakukan setelah rilis

- [ ] Isi `BORDERPAY_WEBHOOK_TOKEN` di `.env.local` VPS, lalu jalankan `pm2 restart formasi --update-env`.
- [ ] Pastikan `PAYMENT_PROVIDER` di VPS kosong atau `borderpay`. Nilai `sandbox` mengalahkan key BorderPay, dan tombol bayar simulasi sekarang mati di produksi.
- [ ] Coba satu transaksi kecil sampai lunas. BorderPay sungguhan belum diuji di rilis ini.
- [ ] Cek deskripsi paket SKD Intensif di admin. Teks "20+ paket" yang lama mungkin masih tersimpan di database.
- [ ] Kirim ulang `https://portalcpns.com/sitemap.xml` di Google Search Console.

## Fitur baru

| Fitur | Lokasi | Isinya |
|---|---|---|
| Kursi Saya | `/dashboard/kursi-saya` | Peringkat di antara peserta yang mengincar formasi sama, dan rencana belajar 7 hari dari topik terlemah |
| Cek Siap Daftar | Halaman formasi, sampai 21 Desember 2026 | Mencocokkan ijazah, usia, STR, dan syarat khusus, plus checklist dokumen |
| Radar formasi | Dashboard | Memberi tahu bila kuota, usia, STR, prodi, atau dokumen formasi tersimpan berubah |
| Bantuan Sanggah | `/sanggah` | Jadwal, pengecekan dasar sanggah, dan draf alasan |

Batasan yang disengaja:

- **Kursi Saya** baru menampilkan zona lolos bila jumlah peserta yang punya skor melebihi kuota, minimal 10 orang. Angkanya dari simulasi, bukan data BKN.
- **Cek Siap Daftar** tidak menilai IPK, karena data SSCASN tidak mencantumkan batasnya. Jawaban peserta hanya tersimpan di browser.
- **Bantuan Sanggah** tidak membuat draf bila berkas peserta memang salah. Panduannya memakai aturan BKN 2024, jadi perlu dicocokkan lagi saat aturan 2026 terbit.

Formasi tersimpan sekarang ikut akun dan sama di semua perangkat. Simpanan lama di browser pindah otomatis saat peserta membuka situs dalam keadaan login.

## Perubahan yang akan dirasakan peserta

- **Akses paket mengikuti yang dibeli.** Eceran membuka satu Tryout Akbar per pembelian. SKD Intensif membuka semua paket kecuali SKB. All-Access membuka semuanya.
- **Waktu ujian dihitung server** dan tetap berjalan walau halaman ditutup. Jawaban tetap ada setelah halaman dimuat ulang.
- **Pengumpulan terlambat** lebih dari 2 menit tetap dinilai, tetapi tidak masuk peringkat.
- **Ujian yang sedang berjalan saat rilis** memulai ulang timernya. Jawabannya dipulihkan.
- **Latihan** berisi 10 soal per sesi, terpisah dari soal paket tryout.
- **Pembelian berikutnya menambah masa aktif**, bukan menimpanya.
- **Password baru** minimal 8 karakter.

## Keamanan dan keandalan

- Soal, mode, waktu mulai, dan penilaian ujian ditentukan server.
- Status pembayaran diverifikasi ke penyedia. Aktivasi paket berjalan satu kali walau notifikasi datang berulang.
- Voucher dihitung saat order lunas, bukan saat dibuat.
- Login, pendaftaran, dan OTP punya batas percobaan per alamat IP.
- Akun Editor tidak lagi menerima data pengguna, order, voucher, dan log audit.
- Ekspor CSV order aman dibuka di spreadsheet.
- Dependensi diperbarui. `pnpm audit --prod` tidak menemukan kerentanan.

## SEO

- Sitemap dipecah menjadi tujuh berkas: halaman, tryout, instansi, jurusan, jabatan, lokasi, formasi.
- Halaman tryout bisa dibaca tanpa login. Soalnya tetap perlu login.
- `/cari` mengirim daftar formasi dan tautan di HTML awal.
- `/jurusan` turun dari sekitar 2 MB menjadi 0,7 MB.
- Judul halaman memakai "CPNS 2026". Data lowongan untuk Google berakhir otomatis saat pendaftaran tutup.
- Halaman gabungan jurusan × provinsi tidak dibuat. Hanya 21% formasi yang mencantumkan provinsi, jadi banyak halamannya akan berisi sama. Gantinya, halaman jurusan punya rincian per provinsi.

## Deploy dan database

- `scripts/deploy-build.sh` membangun versi baru sementara situs lama tetap jalan, lalu menukarnya. Bila versi baru tidak merespons, versi lama dikembalikan.
- Bila RAM tersedia di bawah 2 GB, situs dimatikan selama build. Batasnya diatur lewat `MIN_BUILD_MB`.
- `pnpm db:ensure` menggantikan `db:push --force` saat deploy. Perintah ini hanya menambah, dan menghentikan deploy bila skema database tertinggal.
- Tabel baru: `app_exam_sessions` dan `app_saved_formasi`. Kolom baru: `app_orders.voucher_id`.
- CI sekarang menjalankan test terhadap PostgreSQL.

Variabel lingkungan baru ada di [.env.example](../.env.example), dan langkah deploy di [DEPLOY-VPS.md](../DEPLOY-VPS.md).

## Pengujian

108 test lolos, 12 di antaranya memakai PostgreSQL. Build produksi dijalankan secara lokal dan alur ujian, simpanan, radar, cek syarat, serta draf sanggah dicoba di Chrome. Skrip deploy diuji secara lokal untuk tiga keadaan: berhasil, build gagal, dan versi baru tidak merespons.

## Belum dikerjakan

- Notifikasi radar lewat email atau WhatsApp. Jatah Brevo 300 email per hari dipakai bersama OTP.
- Mode Hari-H dan duel soal. Duel menunggu soal latihan ditambah; sekarang baru sekitar 190.
- Skor lama di leaderboard belum ditinjau ulang.
