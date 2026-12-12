import type { MetadataRoute } from "next";
import { SITE_NAME } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} — Simulasi CAT, Jadwal & Formasi CPNS 2026`,
    short_name: SITE_NAME,
    description:
      "Platform belajar CPNS 2026: cari formasi per jurusan & instansi, pantau jadwal seleksi, baca rangkuman surat edaran, dan simulasi CAT SKD/SKB.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    lang: "id",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
