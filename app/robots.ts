import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // /dashboard, /masuk, /daftar, dan /lupa-password sengaja tidak diblokir: Google harus bisa membukanya untuk membaca noindex
        disallow: [
          "/api/",
          "/admin",
          "/admin/",
          "/checkout/",
          "/tersimpan",
          "/bandingkan",
          "/maintenance",
          "/error/",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
