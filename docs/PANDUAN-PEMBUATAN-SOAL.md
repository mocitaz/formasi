# Panduan Pembuatan, Kisi-Kisi & Mapping Bank Soal — Portal CPNS

Dokumen ini menjadi acuan standar bagi penulis soal **Portal CPNS** (`portalcpns.com`) — mencakup **kisi-kisi resmi, kriteria kualitas soal, mapping jenis & sub-topik soal, format gambar & rumus, hingga struktur import**.

---

## 1. Pilihan Alur Kerja

Anda bisa membuat soal lewat salah satu dari 3 cara berikut:

1. **Google Sheets / Excel (Paling mudah)** — Isi sesuai mapping kolom di Bagian 6, lalu kirim file `.xlsx` / `.csv` beserta folder gambarnya.
2. **File JSON langsung** — Ikuti format JSON di Bagian 9 (bisa langsung di-import hingga 200 soal per batch di menu `/admin` → Bank Soal → Bulk Import).
3. **Input langsung di Web (Role `EDITOR`)** — Minta akses role `EDITOR` ke admin agar bisa input & preview soal langsung di `https://portalcpns.com/admin`.

---

## 2. Komposisi & Kisi-Kisi Resmi SKD CPNS

### A. Komposisi Paket SKD (110 Soal · 100 Menit)

| Kategori | Jumlah Soal | Bobot Skor | Skor Maksimal | Passing Grade (Umum) | Fokus Utama |
| --- | :---: | --- | :---: | :---: | --- |
| **TWK** | 30 | Benar `5`, Salah/Kosong `0` | 150 | **65** | Implementasi nilai kebangsaan, integritas, bela negara, pilar negara, bahasa negara |
| **TIU** | 35 | Benar `5`, Salah/Kosong `0` | 175 | **80** | Kemampuan verbal, numerik, dan figural (logika pola visual) |
| **TKP** | 45 | Skala `5 – 4 – 3 – 2 – 1` | 225 | **166** | Situational Judgement Test (SJT) perilaku kerja ASN |
| **Total** | **110** | — | **550** | **311** *(Kumulatif Umum)* | Jalur Cumlaude/Diaspora: Kumulatif ≥ 311 & TIU ≥ 85 · Disabilitas/Papua: ≥ 286 & TIU ≥ 60 |

---

### B. Kisi-Kisi Detail per Sub-Topik

#### 1) TWK — Tes Wawasan Kebangsaan (5 Sub-Topik)
> **Prinsip utama:** Soal TWK CPNS modern **bukan sekadar hafalan tahun/pasal**, melainkan **penalaran & studi kasus implementasi** dalam kehidupan bernegara dan tugas ASN.

| `subTopic` (Wajib Persis) | Kisi-Kisi & Fokus Materi | Proporsi Ideal / 30 Soal |
| --- | --- | :---: |
| `Nasionalisme` | Pengamalan nilai persatuan, kebinekaan, kepentingan bangsa di atas golongan, identitas nasional, wawasan nusantara | 6 soal |
| `Integritas` | Kejujuran, anti-korupsi, gratifikasi, konflik kepentingan, kode etik & disiplin ASN, konsistensi ucapan–tindakan | 6 soal |
| `Bela Negara` | Kesadaran bela negara, peran warga/ASN menjaga kedaulatan (non-militer/profesi), ancaman ideologi/siber/hoaks, cinta tanah air | 6 soal |
| `Pilar Negara` | Implementasi Pancasila (butir-butir sila), UUD 1945 (hubungan antarlembaga, HAM, otonomi), NKRI, Bhinneka Tunggal Ika | 6 soal |
| `Bahasa Negara` | Ide pokok/kalimat utama, kalimat efektif, EYD V (ejaan, tanda baca, kata baku), kohesi–koherensi paragraf, simpulan bacaan | 6 soal |

#### 2) TIU — Tes Intelegensia Umum (12 Sub-Topik)

> Kisi-kisi KepmenPANRB 674/2026 memuat penalaran induktif dan penalaran matriks. `Verbal — Analogi` dan `Figural — Ketidaksamaan` hanya dipertahankan untuk soal lama, jangan dipakai untuk soal baru.

| Kelompok | `subTopic` (Wajib Persis) | Kisi-Kisi & Fokus Materi | Proporsi Ideal / 35 Soal |
| --- | --- | --- | :---: |
| **Verbal** | `Verbal — Analogi` | Hubungan setara antar kata/kalimat (sebab-akibat, fungsi, bagian-keseluruhan, analogi kalimat) | Soal lama |
| **Verbal** | `Verbal — Penalaran Induktif` | Menarik generalisasi, penjelasan, atau perkiraan yang paling mungkin dari beberapa informasi terpisah | 4 soal |
| **Verbal** | `Verbal — Silogisme` | Penarikan kesimpulan logis dari 2–3 premis (kuantor semua/sebagian, implikasi, modus ponens/tollens, ekuivalensi) | 4 soal |
| **Verbal** | `Verbal — Analitis` | Penalaran posisi duduk, urutan jadwal/peringkat, syarat bersyarat/kombinasi kasus | 4 soal |
| **Numerik** | `Numerik — Berhitung & Pecahan` | Operasi hitung cepat, pecahan, desimal, persen, pangkat, akar, aljabar sederhana | 4 soal |
| **Numerik** | `Numerik — Deret Angka` | Pola aritmetika, geometri, bertingkat, larik loncat (1–2 larik), Fibonacci, kombinasi operasi | 4 soal |
| **Numerik** | `Numerik — Perbandingan Kuantitatif` | Membandingkan nilai $X$ dan $Y$ (atau $P$ dan $Q$) beserta opsi "hubungan tidak dapat ditentukan" | 3 soal |
| **Numerik** | `Numerik — Soal Cerita` | Perbandingan senilai/berbalik nilai, kecepatan–jarak–waktu, untung–rugi, pekerjaan bersama, peluang/statistika dasar, grafik/tabel | 4 soal |
| **Figural** | `Figural — Analogi` | Perubahan pola gambar A → B diterapkan ke C → ? (rotasi, pencerminan, penambahan/pengurangan elemen, perubahan warna/isi) | 3 soal |
| **Figural** | `Figural — Ketidaksamaan` | Menemukan 1 gambar yang berbeda pola dari 5 gambar (arah rotasi, jumlah sisi, simetri, pencerminan) | Soal lama |
| **Figural** | `Figural — Penalaran Matriks` | Kisi 3×3 dengan satu petak kosong, aturannya berlaku mendatar dan menurun | 2 soal |
| **Figural** | `Figural — Serial` | Melanjutkan deret 3–4 gambar ke pola berikutnya secara konsisten | 3 soal |

#### 3) TKP — Tes Karakteristik Pribadi (6 Sub-Topik)
> **Prinsip utama:** Semua soal TKP berbentuk **studi kasus nyata di lingkungan kerja/masyarakat** dengan 5 respons yang sama-sama terlihat positif/masuk akal, dibedakan dari tingkat kematangan sikap (`5` terbaik s.d. `1` terendah).

| `subTopic` (Wajib Persis) | Kisi-Kisi & Indikator Skor 5 | Proporsi Ideal / 45 Soal |
| --- | --- | :---: |
| `Pelayanan Publik` | Ramah, cepat, solutif, pro-warga/kelompok rentan, transparan, tetap patuh SOP | 8 soal |
| `Jejaring Kerja` | Kolaboratif, membangun relasi lintas unit/instansi, komunikasi efektif, terbuka pada masukan | 7 soal |
| `Sosial Budaya` | Toleran, adaptif terhadap perbedaan adat/agama/bahasa, meredam konflik sosial secara inklusif | 7 soal |
| `Teknologi Informasi & Komunikasi` | Mau belajar & memanfaatkan sistem digital untuk efisiensi kerja, menjaga keamanan data/etika digital | 8 soal |
| `Profesionalisme` | Tanggung jawab penuh pada target, bekerja tuntas di bawah tekanan, objektif, memisahkan urusan pribadi vs dinas | 8 soal |
| `Anti-Radikalisme` | Tegas menolak intoleransi/ekstremisme/hoaks pemecah belah, aktif melaporkan sesuai prosedur, menjaga persatuan NKRI | 7 soal |

#### 4) SKB — Seleksi Kompetensi Bidang (8 Rumpun Sub-Topik)

| `subTopic` (Wajib Persis) | Cakupan Materi & Target Instansi |
| --- | --- |
| `Hukum & Peraturan Perundang-undangan` | Hierarki PUU, HTN, HAN, hukum acara, legal drafting (Kemenkum, MA, Kejaksaan, Pemda) |
| `Keuangan Negara & APBN` | Pengelolaan APBN/APBD, akuntansi pemerintahan/SAP, audit internal, perpajakan (Kemenkeu, BPK, BPKP) |
| `Statistika & Analisis Data` | Probabilitas, distribusi, regresi, sampling, indeks harga, interpretasi data (BPS, Bappenas, Analis Kebijakan) |
| `Teknologi Informasi & Keamanan Siber` | Jaringan, basis data, rekayasa perangkat lunak, enkripsi, keamanan informasi, SPBE (Pranata Komputer, BSSN, Komdigi) |
| `Kehutanan & Lingkungan` | Konservasi, AMDAL, pengelolaan DAS, kehutanan sosial, regulasi lingkungan (Kemenhut, KLH) |
| `Keimigrasian & Pemasyarakatan` | UU Keimigrasian, dokumen perjalanan, pengawasan orang asing, sistem pemasyarakatan (Kemenimipas) |
| `Kesehatan Masyarakat` | Epidemiologi, gizi, promosi kesehatan, JKN/BPJS, regulasi Kemenkes & BGN (Tenaga Kesehatan) |
| `Pendidikan & Pedagogik` | Kurikulum, asesmen pembelajaran, psikologi pendidikan, regulasi guru/dosen (Kemendikdasmen, Kemdiktisaintek) |

---

## 3. Mapping Jenis Soal (`examType`, `difficulty`, & Tipe Media)

### A. Mapping `examType`

| `examType` | Kegunaan di Portal CPNS | Kategori yang Valid |
| --- | --- | --- |
| `SKD` | Masuk ke bank soal **Tryout SKD 110 soal** & **Tryout Akbar** (diacak per peserta) | `TWK`, `TIU`, `TKP` |
| `SKB` | Masuk ke bank soal **Tryout SKB** (disaring berdasarkan `subTopic` / `skbTags`) | `SKB` |
| `DRILL` | Latihan kilat / mini drill per topik (10–20 soal) | `TWK`, `TIU`, `TKP`, `SKB` |

### B. Mapping Tingkat Kesulitan (`difficulty`)

| Level | Target Proporsi | Karakteristik Soal |
| --- | :---: | --- |
| `EASY` | ~20–25% | Konsep dasar, 1 langkah penalaran, pola langsung terlihat, cocok untuk pemanasan |
| `MEDIUM` | ~50–55% | Standar ujian CAT BKN sesungguhnya: 2 langkah analisis, butuh ketelitian & manajemen waktu |
| `HOTS` | ~25% | Studi kasus berlapis (C4–C6: analisis/evaluasi), pengecoh sangat mirip, atau gabungan beberapa konsep |

### C. Mapping Tipe Media Soal

| Jenis Media | Kapan Dipakai | Field yang Diisi |
| --- | --- | --- |
| **Teks murni** | Mayoritas TWK, TKP, TIU Verbal, SKB | `stem` + `options[].text` |
| **Teks + Rumus KaTeX** | TIU Numerik (pecahan, akar, aljabar, perbandingan), SKB Statistika/Keuangan | `stem` / `options[].text` / `explanation` dengan `$...$` |
| **1 Gambar Gabungan** | TIU Numerik grafik/tabel, atau TIU Figural 1 gambar utuh (soal + opsi A–E menyatu) | `imageUrl` di soal + teks pendek di opsi (`"A"`–`"E"`) |
| **Gambar Soal + Gambar Opsi** | TIU Figural yang pola soal & masing-masing pilihan A–E terpisah | `imageUrl` di soal + `options[].imageUrl` di tiap opsi A–E |

---

## 4. Kriteria Kualitas Soal (Wajib Dipenuhi)

Agar kualitas bank soal setara (atau lebih baik) dari standar CAT BKN:

1. **Orisinalitas & Bebas Plagiat**
   - Wajib ditulis ulang / parafrase orisinal dengan konteks 2026. Dilarang copy-paste mentah dari modul/buku/website berhak cipta.
2. **Satu Jawaban Pasti & Tidak Ambigu**
   - Untuk TWK/TIU/SKB, hanya boleh ada **1 jawaban yang 100% dapat dipertanggungjawabkan** berdasarkan kaidah logika/matematika/regulasi terbaru (mis. UU ASN No. 20/2023, EYD V, UUD 1945 hasil amandemen).
   - Hindari soal yang masih bisa diperdebatkan tanpa dasar hukum/kaidah jelas.
3. **Pengecoh (Distractor) Homogen & Masuk Akal**
   - Panjang kalimat opsi A–E usahakan seimbang (jangan jawaban benar paling panjang sendiri).
   - Jangan gunakan opsi seperti *"Semua jawaban benar"*, *"A dan B benar"*, atau *"Tidak ada yang benar"* (kecuali format standar TIU Perbandingan Kuantitatif: *"Informasi yang diberikan tidak cukup untuk memutuskan..."*).
   - Sebar posisi kunci jawaban secara merata di A, B, C, D, E (jangan menumpuk di C atau B).
4. **Panjang & Keterbacaan Stem**
   - **TWK & TKP:** 2–5 kalimat yang padat, kontekstual, langsung ke inti masalah (bukan cerpen bertele-tele).
   - **TIU:** Kalimat lugas, hindari kata bersayap; pakai `**tebal**` untuk kata kunci negatif seperti `**kecuali**`, `**bukan**`, `**tidak tepat**`.
5. **Pembahasan (`explanation`) & Trik Cepat (`quickTip`) Bernilai**
   - `explanation` wajib menjelaskan **mengapa jawaban benar itu tepat** (dan bila perlu mengapa pengecoh utama salah), bukan sekadar mengulang kalimat jawaban.
   - `quickTip` maksimal 1–2 kalimat berisi cara cepat/kata kunci agar peserta hemat waktu saat CAT (rata-rata 54 detik/soal).
6. **Khusus TKP: Gradasi Skor Jelas**
   - Skor `5` = paling proaktif, solutif, berintegritas, sesuai nilai BerAKHLAK ASN.
   - Skor `4` = baik & positif, tapi sedikit kurang optimal/proaktif dibanding skor 5.
   - Skor `3` = cukup/normatif/pasif (hanya menjalankan standar minimum).
   - Skor `2` = kurang tepat, defensif, atau menunda tanggung jawab.
   - Skor `1` = tidak profesional, emosional, abai, atau melanggar etika ASN.

---

## 5. Aturan Soal Bergambar (Figural, Grafik, Tabel)

Semua gambar di soal maupun opsi otomatis mendukung **klik untuk zoom/perbesar (lightbox)** di ruang ujian CAT.

### Pola A — 1 Gambar Gabungan di Soal (`imageUrl`)
Cocok untuk **grafik/tabel** atau **figural** di mana gambar soal dan pilihan A–E sudah jadi satu gambar utuh.
- Isi `imageUrl` di soal: `/images/soal/tiu-fig-101.png`
- Opsi `optA`–`optE` cukup diisi `"A"`, `"B"`, `"C"`, `"D"`, `"E"` (atau `"Gambar A"` s.d. `"Gambar E"`).
- Kolom `optA_img`–`optE_img` dikosongkan.

### Pola B — Gambar Terpisah di Soal & Tiap Opsi (`imageUrl` + `optA_img`–`optE_img`)
Cocok untuk **figural** yang gambar pertanyaan terpisah dari 5 gambar pilihan A–E.
- Isi `imageUrl` pada soal: `/images/soal/tiu-fig-102.png`
- Isi `optA_img` s.d. `optE_img`:
  - `/images/soal/tiu-fig-102-a.png`
  - `/images/soal/tiu-fig-102-b.png`
  - `/images/soal/tiu-fig-102-c.png`
  - `/images/soal/tiu-fig-102-d.png`
  - `/images/soal/tiu-fig-102-e.png`
- Kolom `optA`–`optE` tetap wajib diisi teks pendek (misal `"Gambar A"` s.d. `"Gambar E"`), tidak boleh kosong.

### Standar File Gambar
- **Format:** `.svg` (paling direkomendasikan untuk figural karena tajam di semua layar), atau `.webp` / `.png`.
- **Latar belakang:** Putih bersih (`#FFFFFF`) atau transparan dengan garis gelap yang kontras & rapi.
- **Ukuran:** Lebar `800–1200px` untuk gambar soal utama, `300–500px` untuk gambar opsi; usahakan `< 150 KB` per file.
- **Penamaan file:** Huruf kecil semua, tanpa spasi, gunakan tanda hubung `-`.
  - Contoh: `tiu-fig-101.png`, `tiu-fig-101-a.png`, `skb-stat-05.png`.
- **Pengiriman:** Kumpulkan semua gambar dalam **1 folder** (Google Drive / ZIP) dengan nama file yang persis sama dengan yang ditulis di Sheet/JSON. Nantinya semua file masuk ke folder `public/images/soal/`.

---

## 6. Mapping Kolom (Google Sheets / Excel)

| Kolom | Wajib | Format / Nilai Valid | Keterangan |
| --- | :---: | --- | --- |
| `examType` | Ya | `SKD`, `SKB`, `DRILL` | Jenis ujian |
| `category` | Ya | `TWK`, `TIU`, `TKP`, `SKB` | Kategori utama |
| `subTopic` | Ya | Lihat Bagian 2B (harus persis) | Untuk pengacakan & analitik kelemahan peserta |
| `difficulty` | Ya | `EASY`, `MEDIUM`, `HOTS` | Tingkat kesulitan |
| `stem` | Ya | Teks (min. 5 karakter) | Pertanyaan soal (mendukung `**tebal**` dan `$...$`) |
| `imageUrl` | Opsional | `/images/soal/nama-file.png` | Gambar utama pada soal |
| `optA` – `optE` | Ya | Teks (min. 1 karakter) | Isi opsi A–E (jika full gambar, isi `"Gambar A"` dst.) |
| `optA_img` – `optE_img` | Opsional | `/images/soal/nama-file-a.png` | Gambar terpisah untuk tiap opsi A–E |
| `scoreA` – `scoreE` | Ya | Angka `0`–`5` | TWK/TIU/SKB: benar `5`, salah `0` · TKP: wajib unik `5,4,3,2,1` |
| `rationaleA` – `rationaleE` | Opsional | Teks singkat | Khusus TKP: alasan singkat bobot skor tiap opsi |
| `explanation` | Ya | Teks (min. 5 karakter) | Pembahasan lengkap |
| `quickTip` | Opsional | Teks 1–2 kalimat | Trik cepat menjawab |
| `reference` | Opsional | Teks singkat | Dasar hukum / referensi |
| `skbTags` | Opsional | Pisah koma (khusus SKB) | Contoh: `Kemenkeu, BPK, BPKP` |
| `status` | Opsional | `PUBLISHED` / `REVIEW` / `DRAFT` | Default: `PUBLISHED` |

---

## 7. Format Teks & Rumus Matematika (KaTeX)

- **Teks tebal:** bungkus dengan dua bintang, contoh: `**kecuali**`, `**tidak termasuk**`.
- **Paragraf baru:** gunakan baris baru (`\n`).
- **Rumus inline (di dalam kalimat):** bungkus dengan `$...$` (tanpa spasi di ujung dalam):
  - Pecahan: `$\frac{2}{5} \times 25$`
  - Akar: `$\sqrt{144}$`
  - Pangkat: `$x^2 + 3x - 10 = 0$`
  - Persen / perbandingan: `$25\%$` atau `$P > Q$`
- **Tabel:** tulis tiap baris di antara tanda `|`, dengan baris `| --- | --- |` di bawah kepala tabel. Kolom angka otomatis rata kanan. Judulnya ditulis `Tabel: ...` tepat di atas tabel. Di editor admin tersedia tombol **Tabel**. Jangan pakai gambar untuk tabel.

  ```
  Tabel: Pemohon per layanan
  | Layanan | Pemohon | Waktu |
  | --- | --- | --- |
  | KTP | 40 orang | 15 menit |
  ```
- **Rumus blok (tengah/terpisah):** bungkus dengan `$$...$$`.
- **Catatan JSON:** Jika menulis langsung di JSON, backslash `\` harus ditulis ganda `\\` (contoh: `"$\\frac{2}{5}$"`). Di Google Sheets cukup tulis satu backslash (`$\frac{2}{5}$`).

---

## 8. Contoh Target Pembagian Batch Penulisan

Misal ingin menambah **1 paket penuh SKD baru (110 soal)** atau **kelipatannya**:

| Kategori | Jumlah / Batch | Target Level (`EASY` / `MEDIUM` / `HOTS`) | Catatan Khusus |
| --- | :---: | :---: | --- |
| **TWK** | 30 soal | 6 / 16 / 8 | 6 soal per sub-topik, berbasis kasus & EYD V |
| **TIU** | 35 soal | 8 / 19 / 8 | Verbal 12, Numerik 15, Figural 8 (wajib bergambar) |
| **TKP** | 45 soal | 8 / 25 / 12 | 7–8 soal per sub-topik, wajib bobot `5,4,3,2,1` |

---

## 9. Contoh Format JSON Siap Import

```json
[
  {
    "examType": "SKD",
    "category": "TIU",
    "subTopic": "Numerik — Berhitung & Pecahan",
    "difficulty": "MEDIUM",
    "stem": "Nilai dari $\\frac{2}{5} \\times 25 + \\sqrt{144}$ adalah...",
    "options": [
      { "key": "A", "text": "$20$", "score": 0 },
      { "key": "B", "text": "$22$", "score": 5 },
      { "key": "C", "text": "$24$", "score": 0 },
      { "key": "D", "text": "$25$", "score": 0 },
      { "key": "E", "text": "$18$", "score": 0 }
    ],
    "explanation": "$\\frac{2}{5} \\times 25 = 10$ dan $\\sqrt{144} = 12$, sehingga $10 + 12 = 22$.",
    "quickTip": "Sederhanakan $25 \\div 5 = 5$ terlebih dahulu, lalu $2 \\times 5 + 12 = 22$.",
    "status": "PUBLISHED"
  },
  {
    "examType": "SKD",
    "category": "TIU",
    "subTopic": "Figural — Serial",
    "difficulty": "MEDIUM",
    "stem": "Perhatikan pola deret gambar berikut. Gambar yang tepat untuk melengkapi tanda tanya (?) adalah...",
    "imageUrl": "/images/soal/tiu-fig-101.png",
    "options": [
      { "key": "A", "text": "Gambar A", "imageUrl": "/images/soal/tiu-fig-101-a.png", "score": 0 },
      { "key": "B", "text": "Gambar B", "imageUrl": "/images/soal/tiu-fig-101-b.png", "score": 5 },
      { "key": "C", "text": "Gambar C", "imageUrl": "/images/soal/tiu-fig-101-c.png", "score": 0 },
      { "key": "D", "text": "Gambar D", "imageUrl": "/images/soal/tiu-fig-101-d.png", "score": 0 },
      { "key": "E", "text": "Gambar E", "imageUrl": "/images/soal/tiu-fig-101-e.png", "score": 0 }
    ],
    "explanation": "Bangun berotasi 90° searah jarum jam dan jumlah titik hitam bertambah 1 di setiap langkah.",
    "quickTip": "Cek arah rotasi panah utama dulu untuk mengeliminasi 3 opsi salah secara cepat.",
    "status": "PUBLISHED"
  },
  {
    "examType": "SKD",
    "category": "TKP",
    "subTopic": "Pelayanan Publik",
    "difficulty": "HOTS",
    "stem": "Saat antrean loket sedang padat, seorang warga lansia datang tanpa membawa fotokopi KTP padahal dokumen tersebut wajib untuk verifikasi. Sikap Anda sebagai petugas loket adalah...",
    "options": [
      { "key": "A", "text": "Membantu memfotokopikan KTP beliau di mesin kantor agar layanan tetap berjalan sesuai prosedur dan ramah lansia.", "score": 5, "rationale": "Solutif, empatik, dan tetap patuh prosedur verifikasi." },
      { "key": "B", "text": "Mengarahkan beliau ke tempat fotokopi terdekat dan memberikan nomor antrean prioritas saat kembali.", "score": 4, "rationale": "Ramah dan memberi prioritas, namun masih membebani lansia keluar gedung." },
      { "key": "C", "text": "Meminta beliau melengkapi berkas dulu lalu mengambil antrean ulang seperti pemohon lain.", "score": 3, "rationale": "Patuh SOP namun kurang responsif terhadap kelompok rentan." },
      { "key": "D", "text": "Langsung memproses tanpa fotokopi KTP supaya cepat selesai.", "score": 2, "rationale": "Melanggar kelengkapan administrasi verifikasi." },
      { "key": "E", "text": "Menolak melayani karena dokumen tidak lengkap dan menyuruh datang besok.", "score": 1, "rationale": "Tidak berorientasi pada pelayanan publik." }
    ],
    "explanation": "ASN wajib memberikan pelayanan prima yang ramah kelompok rentan (lansia/disabilitas) tanpa melanggar ketentuan verifikasi administrasi.",
    "quickTip": "Pilih opsi yang paling solutif, pro-masyarakat, dan tetap taat aturan.",
    "reference": "UU No. 25 Tahun 2009 tentang Pelayanan Publik",
    "status": "PUBLISHED"
  }
]
```

---

## 10. Checklist QA Sebelum Diserahkan

- [ ] Setiap soal memiliki tepat **5 opsi (A–E)** dan tidak ada teks opsi yang kosong.
- [ ] `subTopic` persis mengikuti daftar resmi pada Bagian 2B.
- [ ] **TWK/TIU/SKB:** tepat 1 opsi bernilai `5`, 4 opsi lainnya `0`, posisi kunci tersebar merata.
- [ ] **TKP:** skor lengkap `5, 4, 3, 2, 1` tanpa duplikat, gradasi sikap jelas, dan `rationale` terisi.
- [ ] Pembahasan (`explanation`) menjelaskan alasan logis/dasar hukumnya, bukan sekadar mengulang opsi benar.
- [ ] Semua nama file di `imageUrl` / `opt*_img` cocok persis dengan file gambar di folder kiriman (huruf kecil + ekstensi).
- [ ] Soal orisinal, sesuai EYD V, dan bebas konflik regulasi lama.

## Lampiran teknis — Katalog paket bawaan

Perintah berikut memeriksa file repository. Revisi editor di database produksi berada di luar cakupannya.

| Perintah | Efek |
| --- | --- |
| `pnpm bank:validate` | Memeriksa soal, gambar, komposisi, durasi, referensi ID, dan kesesuaian katalog dengan rencana. |
| `pnpm bank:validate --strict` | Juga gagal jika ada peringatan editorial. |
| `pnpm bank:build-packages --dry-run` | Memeriksa rencana tanpa menulis file. Ini juga perilaku bawaan tanpa argumen. |
| `pnpm bank:build-packages --write` | Membuat katalog jika belum ada atau menambahkan paket di akhir. Katalog identik dibiarkan utuh. |

Untuk menambah paket penuh SKD atau SKB, daftarkan modul soal baru di `lib/tryout/bank-modules.ts` jika perlu. Tambahkan entri di akhir `scripts/package-plan.json`. Setiap baris dalam `questionIds` berisi ID yang dipisahkan spasi sesuai urutan kurasi. Gunakan ID soal terbit yang belum terpakai di paket lain. Jalankan dry-run, periksa hasilnya, lalu gunakan `--write` dan jalankan validasi serta `pnpm test`. Tinjau perubahan pada rencana dan `data/bank-soal/packages.json` bersama-sama.

Generator menolak perubahan metadata, penghapusan dan pengurutan ulang paket lama, termasuk urutan ID soal. Tes regresi memeriksa checksum 32 paket awal. Perubahan disengaja pada paket lama memerlukan peninjauan tersendiri atas dampaknya terhadap sesi dan riwayat peserta.

Saat isi paket lama diganti, catat susunan lamanya di `data/soal-pensiun.json`. Soalnya tetap di bank untuk riwayat peserta, tidak dibuka sebagai latihan publik, dan susunan lama yang tersimpan di database tidak menimpa isi baru. SKD #09 dan #10 diganti dengan cara ini pada 25 Desember 2026.

Opsi identik dengan skor sama serta pertanyaan dan opsi identik dalam paket yang sama menghasilkan peringatan editorial. Opsi identik dengan skor berbeda menggagalkan validasi. Pengulangan teks pertanyaan di seluruh bank hanya dihitung sebagai informasi karena opsi bisa berbeda. CI dan pemeriksaan pra-deploy menjalankan validasi ketat. Tes regresi juga mensyaratkan nol peringatan editorial.
