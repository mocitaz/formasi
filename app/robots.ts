import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/data/",
          "/admin",
          "/admin/",
          "/dashboard",
          "/dashboard/",
          "/masuk",
          "/daftar",
          "/checkout/",
          "/tersimpan",
          "/bandingkan",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
