# Formasi

Mirror publik data formasi **Seleksi CASN Nasional 2026** dari [SSCASN BKN](https://sscasn.bkn.go.id/daftar-formasi/), dipecah per jurusan dan bisa dicari langsung dari jurusan, jabatan, instansi, atau lokasi. Data disinkronkan otomatis setiap jam.

> Situs independen, bukan milik BKN. Data: SSCASN BKN. Pendaftaran resmi hanya di sscasn.bkn.go.id.

## Stack

Next.js 15 (App Router) · TypeScript strict · Tailwind CSS v4 · Lucide · Geist Sans/Mono · MiniSearch · Zod · Vercel Blob · Vitest. Tanpa database.

## Cara kerja

```
GitHub Actions (5 * * * *)  ──►  pnpm sync  ──►  API SSCASN (1 request)
                                    │
                                    ├─ validasi Zod, tolak jika baris < 50% snapshot lama
                                    ├─ normalisasi: pecah " | ", jenjang, sinonim, SEMUA JURUSAN, mapel guru, provinsi
                                    ├─ hash SHA-256 → sama? hanya meta.checkedAt diperbarui
                                    ├─ tulis ke Vercel Blob (lihat tabel di bawah) + diff
                                    └─ POST /api/revalidate  ──►  revalidateTag("formasi")
Next.js (ISR) membaca Blob → halaman statis di CDN; pencarian berjalan di browser (index/search.json).
```

Browser pengguna tidak pernah memanggil API BKN.

| File di Blob | Isi |
| --- | --- |
| `meta.json` | hash, status (`ok`/`stale`), waktu sync, jumlah baris & kuota |
| `snapshot/latest.json` | semua formasi ternormalisasi (teks persyaratan di-dedupe) |
| `snapshot/<YYYY-MM-DDTHH>.json.gz` | respons mentah BKN per jam (arsip) |
| `changes.json` | 500 perubahan terakhir (baru / dihapus / kuota) |
| `index/search.json` | index MiniSearch + data ringkas untuk filter di klien |
| `agg/{jurusan,jabatan,instansi,lokasi}.json` | agregat siap pakai |
| `qa.json`, `sync-log.json` | laporan QA normalisasi & riwayat 72 sync terakhir |
| `logo/<instansi>.webp` | logo instansi (diunduh sekali) |

Tanpa `BLOB_READ_WRITE_TOKEN`, semua file ditulis ke folder lokal `.data/` (untuk pengembangan).

## Setup lokal

```bash
pnpm install
cp .env.example .env.local   # boleh dibiarkan kosong untuk mode lokal
pnpm sync                    # ambil data pertama ke .data/
pnpm dev                     # http://localhost:3000
```

Skrip lain: `pnpm test` (Vitest), `pnpm lint` (ESLint + tsc), `pnpm build`, `pnpm sync --force` (tulis ulang walau data tidak berubah), `pnpm verify` (bandingkan situs dengan sumber BKN: jumlah baris, total kuota, ID, kuota per formasi, event lain).

## Environment

| Nama | Wajib | Isi |
| --- | --- | --- |
| `BLOB_READ_WRITE_TOKEN` | produksi | Token Vercel Blob (Storage → Blob → Connect) |
| `BLOB_BASE_URL` | tidak | Base URL publik Blob; otomatis diturunkan dari token bila kosong |
| `REVALIDATE_SECRET` | ya | Secret untuk `POST /api/revalidate` |
| `CRON_SECRET` | Vercel Cron | Dikirim Vercel sebagai `Authorization: Bearer …` ke `/api/cron/sync` |
| `SOURCE_URL` | tidak | Default `https://api-rekrutmen.bkn.go.id/portal/api/spf`. Cek tiap awal musim (endpoint pindah tiap tahun) |
| `ALERT_WEBHOOK_URL` | tidak | Webhook Discord/Telegram, dikirim saat 3 sync gagal berturut-turut |
| `NEXT_PUBLIC_SITE_URL` | ya | Domain produksi, mis. `https://formasi.id` |
| `NEXT_PUBLIC_CONTACT_URL` | tidak | Tautan kontak untuk permintaan koreksi di `/tentang` |
| `EVENT_FILTER` | tidak | Event yang disimpan, pisahkan koma (nama persis atau `event_id`). Default `Seleksi CASN Nasional 2026` |
| `NEXT_PUBLIC_SELEKSI_LABEL` | tidak | Label seleksi di judul & meta halaman. Default `CASN Nasional 2026` |

### Fokus satu event

API SSCASN memuat beberapa event sekaligus (mis. CASN Nasional, CASN Sekolah Rakyat, Guru Agama Sekolah Rakyat, Sekolah Kedinasan). Sync memakai **allowlist** `EVENT_FILTER`: baris dari event lain dibuang sebelum apa pun ditulis (termasuk arsip mentah per jam), jadi tidak pernah tampil di situs, pencarian, API, maupun sitemap. Event baru yang muncul di API tidak ikut sampai ditambahkan ke `EVENT_FILTER`. Saat filter diubah, sync berikutnya membangun ulang data dari nol (tanpa diff ke data lama).

## Deploy ke Vercel

1. Push repo ke GitHub, lalu **Import Project** di Vercel (framework terdeteksi otomatis, pnpm).
2. Di Vercel: **Storage → Create → Blob**, hubungkan ke project. `BLOB_READ_WRITE_TOKEN` otomatis terpasang.
3. Tambahkan env `REVALIDATE_SECRET`, `CRON_SECRET`, `NEXT_PUBLIC_SITE_URL` (dan opsional lainnya) di Vercel.
4. Isi data pertama **sebelum** build produksi pertama, dari laptop:
   ```bash
   BLOB_READ_WRITE_TOKEN=vercel_blob_rw_… pnpm sync
   ```
   lalu Redeploy. (Tanpa data, situs menampilkan "Data belum tersedia".)
5. Di GitHub repo → **Settings → Secrets and variables → Actions**:
   - Secrets: `BLOB_READ_WRITE_TOKEN`, `REVALIDATE_SECRET`, `ALERT_WEBHOOK_URL` (opsional)
   - Variables: `NEXT_PUBLIC_SITE_URL`, `SOURCE_URL` (opsional)

   Workflow `.github/workflows/sync.yml` lalu berjalan tiap jam di menit ke-5 (GitHub bisa terlambat beberapa menit).

### Penjadwal: GitHub Actions vs Vercel Cron

- **GitHub Actions (default, gratis)**: cron per jam. Jalankan manual lewat tab Actions → "Sync formasi" → Run workflow.
- **Vercel Cron**: `vercel.json` berisi cron harian `5 0 * * *` ke `/api/cron/sync` sebagai cadangan (Vercel Hobby hanya mengizinkan cron harian). Di Vercel Pro, ubah jadwal ke `5 * * * *` (atau `*/30 * * * *` saat musim pendaftaran ramai) dan matikan workflow GitHub agar tidak dobel.

## Sync manual

```bash
pnpm sync           # laporan: jumlah baris, total kuota, prodi per jenjang, daftar prodi LAINNYA
pnpm sync --force   # tulis ulang semua file walau hash sama
```

Atau trigger endpoint (butuh `CRON_SECRET`):

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://formasi.id/api/cron/sync
```

## Data referensi (`data/`)

| File | Fungsi |
| --- | --- |
| `sinonim.json` | slug kanonik → ejaan BKN (mis. `S-1 HUKUM` dan `S-1 ILMU HUKUM` → `s1-hukum`) |
| `alias.json` | istilah awam → kata kunci prodi (`it`, `akutansi`, `hukum islam`, …) |
| `wilayah.json` | 38 provinsi (+ regional) dan kab/kota → provinsi. Tambah entri bila laporan sync menampilkan "lokasi tak terpetakan" |
| `logo-map.json` | nama instansi → file logo resmi SSCASN + singkatan untuk monogram |
| `logo-overrides.json` | timpa logo per instansi (URL https) |

## Struktur

```
app/                    halaman (/, /cari, /formasi/[id], /jurusan, /jurusan/[slug], /jabatan/[slug],
                        /instansi/[slug], /lokasi/[slug], /terbaru, /status, /tentang),
                        API (/api/formasi, /api/revalidate, /api/cron/sync), /data/search.json, /logo/[file],
                        sitemap, robots, opengraph-image
components/             UI (Logo, SearchBox, SearchPage, FormasiCard, …)
lib/normalize.ts        pecah & normalisasi prodi, lokasi, instansi
lib/search-engine.ts    parser kueri (jenjang, alias), MiniSearch, faset, sort
lib/sync/run.ts         crawler
lib/data.ts             pembaca data untuk halaman (unstable_cache tag "formasi")
public/brand/           logo SVG (warna, hitam, putih; simbol & lockup)
scripts/sync.ts         CLI `pnpm sync`
tests/                  Vitest
```

## API publik

`GET /api/formasi?jurusan=s1-akuntansi&lokasi=jawa-barat&instansi=…&jabatan=…&pengadaan=CPNS&jenis=UMUM&limit=100&offset=0`

Read-only, `Cache-Control: s-maxage=3600, stale-while-revalidate=86400`, CORS terbuka.
