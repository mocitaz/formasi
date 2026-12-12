import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: process.env.DOCKER_BUILD === "1" ? "standalone" : undefined,
  poweredByHeader: false,
  images: {
    formats: ["image/webp"],
    deviceSizes: [640, 828, 1080, 1200],
    imageSizes: [32, 40, 48, 64, 96, 128],
    minimumCacheTTL: 86400,
  },
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        // Biarkan Next.js ISR meng-cache di VPS, tapi cegah CDN/edge (DNSCloud) menahan HTML lama
        // yang menunjuk ke hash CSS/JS build sebelumnya (penyebab 404 setelah deploy).
        source: "/((?!_next/static|_next/image|logo|api|data|terbaru/feed\\.xml|icon\\.svg|favicon\\.ico).*)",
        headers: [{ key: "Cache-Control", value: "public, max-age=0, s-maxage=0, must-revalidate" }],
      },
    ];
  },
  async redirects() {
    return [
      // Redirect permanen domain lama & www ke apex domain portalcpns.com
      {
        source: "/:path*",
        has: [{ type: "host", value: "formasi.web.id" }],
        destination: "https://portalcpns.com/:path*",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.formasi.web.id" }],
        destination: "https://portalcpns.com/:path*",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.portalcpns.com" }],
        destination: "https://portalcpns.com/:path*",
        permanent: true,
      },
      { source: "/formasi", destination: "/cari", permanent: false },
      { source: "/pelamar", destination: "/statistik", permanent: false },
      { source: "/terbaru", destination: "/cari", permanent: true },
      { source: "/terbaru/feed.xml", destination: "/cari", permanent: true },
    ];
  },
};

export default nextConfig;
