# Audit admin dan saran pengembangan (25 Des 2026)

Bagian pertama soal panel Admin/Editor. Saran di luar keamanan untuk seluruh produk ada di [bagian akhir](#saran-di-luar-keamanan).

## Status (25 Des 2026)
Tanda: ✅ selesai · 🟡 sebagian · ⬜ belum. Yang bertanda selesai sudah lolos lint dan tes di lokal, **belum di-commit atau di-deploy**, dan belum diuji di PostgreSQL.

| Status | Pekerjaan |
|---|---|
| ✅ | Konfirmasi alasan dan password untuk tandai lunas, batalkan pesanan, ubah harga, hapus pengguna |
| ✅ | Hapus pengguna ditolak bila ada riwayat ujian atau pembayaran |
| ✅ | Riwayat tindakan: cari, saring, per halaman, unduh CSV; email uji dan penyegaran data tercatat |
| 🟡 | Sesi staf 12 jam sudah; verifikasi dua langkah belum |
| ✅ | Buku Salah tersimpan di akun |
| ✅ | "Tryout untukmu" menampilkan paket terkunci saat yang gratis habis |
| ✅ | Buka ulang percobaan (hasil lama diarsipkan), moderasi peringkat, catatan pindah tab |
| ✅ | Halaman detail peserta dan Kesehatan sistem |
| ✅ | Saran per halaman (SEO sebagian) |
| ✅ | Ajakan menurut jadwal (hitung mundur, tryout gratis, pemberitahuan 5–8 Jan) dan email yang dikirim Admin, dengan tautan berhenti berlangganan |
| ✅ | Halaman Peringkat dan Notifikasi |
| ✅ | Daftar Pengguna dan detail peserta dirombak, dengan cara daftar dan jejak masuk |
| ✅ | Halaman Aktivitas peserta dan tamu (30 hari, tanpa IP) |

## Cakupan
- Dilihat di browser lokal (mode berkas, akun demo): 17 tab sebagai Admin, ringkasan sebagai Editor, 2 halaman di HP.
- Dibaca di kode: penjaga akses semua rute `/api/admin/*`, API pengguna dan pesanan, batas login, pencatatan tindakan.
- **Belum diperiksa:** formulir editor soal, impor massal, dialog tiap tombol, mode PostgreSQL, dan tindakan yang mengubah data (tidak ada yang diklik).

## Yang sudah bagus
- Semua rute admin lewat satu pembungkus `staffRoute`; Editor mendapat 403 di pengguna, pesanan, sesi, dan analitik.
- Editor tidak bisa menayangkan soal sendiri (aturan di `lib/tryout/content.ts`).
- Admin terakhir dan akun sendiri dilindungi dari penurunan peran atau hapus.
- Login dibatasi per IP dan per email.
- (Baru, 25 Des) Tindakan berisiko meminta alasan dan password, dan riwayatnya bisa diekspor.
- Perubahan status pesanan mengecek status lama, dan pencabutan akses dicatat.

## Temuan

### P0 — keamanan dan data
| # | Status | Temuan | Saran |
|---|---|---|---|
| 1 | 🟡 | Sesi Admin berlaku 30 hari, sama dengan peserta, tanpa verifikasi dua langkah. | Sesi staf 12 jam, plus OTP email atau TOTP saat masuk. |
| 2 | ✅ | Hapus pengguna, ubah harga, dan "Tandai Lunas" tidak meminta kata sandi ulang atau alasan. | Minta alasan wajib dan sandi ulang; simpan alasannya di riwayat. |
| 3 | ✅ | Hapus pengguna adalah hapus permanen. Dampaknya ke riwayat ujian dan transaksi belum saya uji. | Ganti menjadi nonaktif/anonimkan; uji dulu dengan salinan data. |
| 4 | ✅ | Riwayat tindakan hanya menampilkan 100 terakhir, tanpa saring tanggal atau ekspor. | Halaman bertahap, saring per pelaku/jenis/tanggal, ekspor CSV. |
| 5 | ✅ | Kirim email uji dan revalidasi data formasi tidak tercatat di riwayat. | Catat keduanya. |

Sisa dari temuan 1: verifikasi dua langkah (saran: aplikasi autentikator, diaktifkan per staf, dengan jalan darurat lewat VPS). Temuan 3 diselesaikan dengan menolak hapus, bukan anonimisasi.

### P1 — operasional (yang akan terasa saat peserta bertambah)
| # | Status | Temuan | Saran |
|---|---|---|---|
| 6 | ✅ | Tidak ada cara mengulang percobaan peserta yang ujiannya bermasalah (rute sesi hanya baca). | "Buka ulang percobaan" dengan alasan, hasil lama diarsipkan, bukan dihapus. |
| 7 | ✅ | Data satu peserta tersebar di Pengguna, Pesanan, dan Pantau tryout. | Halaman detail peserta. |
| 8 | ✅ | Peringkat SKD publik tidak punya moderasi. | Tombol "keluarkan dari peringkat" untuk akun uji atau curang. |
| 9 | ✅ | Hitungan pindah tab hanya ada di browser peserta. | Simpan bersama hasil, tampilkan di Pantau tryout. |
| 10 | ✅ | Kondisi server dipantau manual. | Halaman Kesehatan sistem. |

Catatan untuk temuan 6–10: hasil setelah dibuka ulang tidak masuk peringkat; hitungan pindah tab dilaporkan perangkat peserta, jadi petunjuk saja; cek backup membaca `~/backups` (atau `BACKUP_DIR`) di server. Deploy menambah tabel `app_attempt_archive` dan dua kolom di `app_attempts` lewat `db:ensure`.

## Saran per halaman
Dikerjakan 25 Des. ✅ selesai · 🟡 sebagian. Belum di-commit, dan jalur PostgreSQL belum diuji.

| Status | Halaman | Yang dikerjakan | Sisa |
|---|---|---|---|
| ✅ | Ringkasan | 2 kolom di HP, pendapatan 7 dan 30 hari, sinkron gagal masuk "Perlu Ditangani". | |
| ✅ | Bank soal | Statistik satu baris, ubah massal (status, subtopik, kesulitan), cari soal mirip. | 120 soal latihan belum diarsipkan (keputusan isi). |
| ✅ | Tinjauan | Kartu nol disembunyikan, beda sebelum/sesudah, pintasan S dan K. Catatan pengembalian sudah ada. | |
| ✅ | Paket tryout | Cari dan saring, pratinjau tanpa kunci, jadwal tayang. | |
| ✅ | Pantau tryout | Saring tanggal, rata-rata per paket, tanda terlalu cepat, buka ulang percobaan. | |
| ✅ | Kualitas soal | Laporan dan Analisis digabung, balas pelapor lewat email, "sedang dicek", kunci dicurigai, sisa pengerjaan yang dibutuhkan. | |
| ✅ | Pesanan | Aksi pindah ke panel detail, linimasa, notifikasi gateway, catatan pengembalian dana, batal disembunyikan. | Jejak webhook hanya untuk pesanan setelah deploy. |
| ✅ | Harga | Pratinjau kartu, harga promo terjadwal. | |
| ✅ | Promo | Masa berlaku voucher, pemakaian dari pesanan lunas, banyak pengumuman berjadwal dan bersasaran. | |
| ✅ | Pengguna | Label "Staf", terakhir aktif, transaksi lunas, saring belum pernah tryout, unduh CSV. | |
| ✅ | Pengunjung | Corong sudah ada sebelumnya. | Butuh PostgreSQL. |
| 🟡 | Pantau SEO | Satu skor; ringkasan tampil dulu, audit halaman menyusul. | Ukur waktu muat di produksi. |
| ✅ | Radar formasi | Waktu sinkron terakhir, tombol jalankan, peringatan lebih dari 24 jam. | Tombol jalankan belum dicoba. |
| ✅ | Insight AI Chat | Tandai jawaban buruk, ide FAQ, ide artikel. | |
| ✅ | Email Center | Log terkirim/gagal per penerima. | Terisi mulai setelah deploy. |
| ✅ | Riwayat | Saring, halaman, unduh CSV. | |

## Temuan isi: soal kembar
Dari 3.360 soal bawaan, 1.434 adalah salinan persis (teks dan opsi sama), dan 28 dari 32 paket memuat soal yang sama lebih dari sekali. Terparah: SKB #05, 78 dari 100 soal adalah ulangan. Ini perlu diperbaiki sebelum menambah fitur lain.

## Halaman baru yang layak
Sudah: 1 sampai 4. Antrean Dukungan belum.

1. ✅ **Detail peserta**: akun, paket, pesanan, percobaan, notifikasi, tombol bantu (reset sandi, buka ulang percobaan).
2. ✅ **Kesehatan sistem**: database, Redis, sinkron BKN, webhook BorderPay, email, backup terakhir, versi rilis.
3. ✅ **Peringkat**: lihat papan SKD dengan nama asli, moderasi, atur batas minimum peserta.
4. ✅ **Notifikasi**: kirim pemberitahuan ke segmen peserta.
5. **Dukungan**: kendala peserta dalam satu antrean (laporan soal, pembayaran, ujian).

Belum perlu sekarang: CRM, A/B testing, dan peran staf tambahan. Penggunanya masih sedikit.

## Arah desain
Ikuti halaman peserta untuk warna, sudut kartu, dan dropdown, tetapi **jangan** banner foto. Admin butuh padat: satu baris angka ringkas, tabel dengan saringan di atasnya, detail di panel samping.

## Urutan kerja yang disarankan
1. 🟡 P0 nomor 1–3 (tinggal verifikasi dua langkah).
2. ✅ Detail peserta dan buka ulang percobaan.
3. ✅ Kesehatan sistem.
4. Perapian desain (statistik ringkas, HP 2 kolom, pesanan).
5. Sisanya.

## Audit lanjutan yang disarankan
- Uji semua tindakan tulis dengan database PostgreSQL salinan, termasuk dampak hapus pengguna.
- Tinjauan keamanan unggah gambar dan impor soal.
- Uji beban halaman Pengguna, Pesanan, dan Bank soal dengan ribuan baris.

## Saran di luar keamanan

### Momen yang sedang berjalan
Pendaftaran ditutup 27 Desember, pengumuman seleksi administrasi 5–8 Januari 2027. Setelah 27 Desember kebutuhan orang bergeser dari **mencari formasi** ke **latihan SKD**.

| Kapan | Lakukan |
|---|---|
| Sekarang sampai 27 Des | Jangan rilis perubahan besar saat ramai. Tampilkan hitung mundur dan ajakan cek syarat. |
| 28 Des – 4 Jan | Beranda publik dan dashboard menonjolkan tryout SKD gratis. |
| 5–8 Jan | Pemberitahuan dan email: "Lolos administrasi? Mulai latihan SKD." |

### Belajar (alasan orang kembali)
1. ✅ **Buku Salah tersimpan di akun** (sebelumnya hanya di browser). Disusun dari hasil ujian di server; tabel baru `app_mistake_marks` dibuat `db:ensure` saat deploy.
2. **Latihan ulang soal salah**: kerjakan lagi 20 soal yang pernah salah, tanpa memakai jatah paket.
3. **Preferensi di tab Belajar tidak dipakai** (target skor, soal per hari, waktu). Pakai untuk garis target di rapor, atau hapus.
4. **Grafik kemajuan per subtes** dari percobaan ke percobaan, bukan hanya skor total.

### Penjualan
1. Setelah hasil ujian, satu ajakan sesuai kelemahan, mis. "TIU kurang 75 poin, ada 4 paket figural".
2. Perbandingan paket dalam satu tabel; deskripsi paket sekarang berisi hitungan yang sulit dibandingkan.
3. Contoh pembahasan gratis yang bisa dilihat tamu, supaya kualitasnya kelihatan sebelum membayar.
4. Catat corong: daftar, tryout pertama, lihat harga, bayar. Sekarang hanya tiga peristiwa yang dicatat.

### Kepercayaan pada soal
1. Tampilkan "Soal ini sudah ditinjau" beserta tanggalnya di pembahasan.
2. Beri tahu pelapor saat laporannya selesai.
3. Cantumkan dasar aturan pada soal yang mengutip regulasi.

### Kecepatan dan HP
1. Peringkat hasil ujian mengirim foto profil utuh untuk tiap baris (bisa 50 baris). Sajikan foto lewat alamat gambar yang bisa di-cache.
2. Simpan hasil peringkat SKD di `/tryout` beberapa menit; sekarang dihitung tiap halaman dibuka.
3. `manifest.ts` sudah ada; tambahkan ajakan "Pasang di layar utama" setelah tryout pertama.
4. Periksa halaman ujian di HP murah dan jaringan lambat.

### Berbagi
1. Kartu skor sudah ada; tambahkan kode ajakan supaya terlihat siapa datang dari mana.
2. Halaman peringkat Tryout Nasional yang bisa dibagikan, dengan nama tersensor.

### Kualitas rilis
1. Jalankan tes database (`TEST_DATABASE_URL`) sebelum merge; di lokal selalu dilewati.
2. Aktifkan `ALERT_WEBHOOK_URL` supaya kegagalan sinkron terkirim otomatis.
3. Satu tes alur penuh di browser: daftar, ujian, kumpulkan, rapor.

### Urutan yang saya sarankan
1. ✅ Buku Salah tersimpan di akun.
2. Persiapan momen 28 Des – 8 Jan (beranda, pemberitahuan, email).
3. Latihan ulang soal salah.
4. Corong penjualan dan ajakan setelah hasil.
5. Sisanya.
