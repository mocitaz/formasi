export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://portalcpns.com").replace(/\/+$/, "");
export const SITE_NAME = "Portal CPNS";
export const SSCASN_URL = "https://sscasn.bkn.go.id/";
export const SSCASN_FORMASI_URL = "https://sscasn.bkn.go.id/daftar-formasi/";
export const CONTACT_URL = process.env.NEXT_PUBLIC_CONTACT_URL || null;
export const DISCLAIMER =
  "Platform belajar independen, bukan situs resmi BKN atau instansi pemerintah. Pendaftaran CPNS hanya melalui sscasn.bkn.go.id.";
/** Label seleksi yang ditampilkan (sesuaikan dengan EVENT_FILTER sync). */
export const SELEKSI_LABEL = process.env.NEXT_PUBLIC_SELEKSI_LABEL || "CASN Nasional 2026";
/** Label untuk judul & deskripsi mesin pencari, mengikuti istilah yang dipakai pelamar. */
export const SEO_LABEL = process.env.NEXT_PUBLIC_SEO_LABEL || "CPNS 2026";

/** Untuk halaman yang memakai gambar beranda. Naikkan v bila desain berubah, supaya CDN dan WhatsApp mengambil yang baru. */
export const OG_HOME = "/opengraph-image?v=2";
