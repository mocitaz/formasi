export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://formasi.id").replace(/\/+$/, "");
export const SITE_NAME = "Formasi";
export const SSCASN_URL = "https://sscasn.bkn.go.id/";
export const SSCASN_FORMASI_URL = "https://sscasn.bkn.go.id/daftar-formasi/";
export const CONTACT_URL = process.env.NEXT_PUBLIC_CONTACT_URL || null;
export const DISCLAIMER = "Situs independen, bukan milik BKN. Data: SSCASN BKN. Pendaftaran resmi hanya di sscasn.bkn.go.id.";
/** Label seleksi yang ditampilkan (sesuaikan dengan EVENT_FILTER sync). */
export const SELEKSI_LABEL = process.env.NEXT_PUBLIC_SELEKSI_LABEL || "CASN Nasional 2026";
