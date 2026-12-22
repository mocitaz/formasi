# Evaluasi SEO Portal CPNS

Buka **Pantau SEO → Search Console** di panel admin. Koneksi GSC yang sudah ada hanya dipakai di server. Hasil sukses disimpan di memori hingga enam jam untuk properti dan periode terakhir. Memuat ulang secara paksa melewati cache. Halaman publik tidak memanggil API Google.

- Total memakai agregat properti. Periode mengikuti tanggal Pasifik dan berakhir dua hari sebelum hari ini.
- **Quick Wins** menyaring hingga 1.000 pasangan kueri dan URL jabatan atau instansi teratas berdasarkan klik. Ambang awalnya minimal 20 impresi, posisi 1–15 dan CTR di bawah 3%. Periksa halaman yang ditautkan dan bandingkan CTR pada posisi serupa untuk dua periode sama panjang setelah perubahan terindeks.
- **Jurusan** mencari istilah pendidikan dengan minimal 20 impresi dalam 500 kueri teratas. Sampel dapat melewatkan kueri tanpa klik. Periksa juga ekspor GSC berdasarkan impresi. Bedakan nama instansi dari kualifikasi ijazah.

## Mengaktifkan halaman jurusan

Biarkan `SEO_JURUSAN_SLUGS` kosong sampai ada bukti permintaan untuk jenjang dan program studi tertentu. Periksa slug pada filter jurusan di halaman Cari. Gunakan daftar slug yang dipisahkan koma, maksimal delapan slug unik per rilis. Samakan pengaturan saat build dan saat menjalankan server. Jangan masukkan slug semua jurusan.

Sesudah rilis, periksa bahwa halaman terpilih mengembalikan HTTP 200, canonical mengarah ke dirinya sendiri, dan URL muncul di `/sitemaps/halaman.xml`. Jika slug dihapus dari konfigurasi atau tidak ada dalam snapshot, URL kembali mengarah ke filter Cari dengan HTTP 308 setelah cache diperbarui. Redirect permanen yang lama dapat tersimpan di browser. Periksa dengan klien tanpa cache.
