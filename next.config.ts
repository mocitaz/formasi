import type { NextConfig } from "next";

// Nilai di-inline saat build. Proses lama tidak boleh mengaku sebagai rilis baru
// hanya karena variabel lingkungan PM2 atau direktori .next berubah.
const release = process.env.FORMASI_RELEASE_ID;
if (release && !/^[a-f0-9]{40}-[a-z0-9-]{1,64}$/.test(release)) throw new Error("FORMASI_RELEASE_ID tidak valid");

const nextConfig: NextConfig = {
  env: { FORMASI_BUILD_ID: release ?? "local" },
  ...(release ? { generateBuildId: () => release } : {}),
  output: process.env.DOCKER_BUILD === "1" ? "standalone" : undefined,
  // Mendukung build terpisah saat pengujian & cegah Next.js memindai lockfile direktori induk.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  outputFileTracingRoot: process.cwd(),
  // Saat build di VPS (SKIP_BUILD_CHECKS=1), lint & typecheck sudah diverifikasi di job CI `check`
  // agar VPS ber-RAM terbatas tidak kena OOM/SIGKILL saat fase typecheck ulang.
  eslint: { ignoreDuringBuilds: process.env.SKIP_BUILD_CHECKS === "1" },
  typescript: { ignoreBuildErrors: process.env.SKIP_BUILD_CHECKS === "1" },
  poweredByHeader: false,
  devIndicators: false, // Hindari indikator dev menutupi menu akun di layar kecil.
  images: {
    formats: ["image/webp"],
    deviceSizes: [640, 828, 1080, 1200, 1920],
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
        // Indeks pencarian boleh dimuat Googlebot untuk merender /cari, tapi jangan muncul di hasil pencarian
        source: "/data/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
      {
        // Browser caching untuk media/logo non-hashed (24 jam + SWR, tanpa immutable agar update langsung terbaca)
        source: "/(images|brand|hero|logo)/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
      {
        // Rute privat/terautentikasi tidak boleh di-cache oleh proxy/CDN publik
        source: "/(dashboard|admin|checkout|masuk|daftar|lupa-password|tersimpan)(/.*)?",
        headers: [{ key: "Cache-Control", value: "private, no-store, max-age=0" }],
      },
      {
        // OpenGraph image dirender lewat Satori/Resvg (berat CPU): wajib di-cache Cloudflare agar tidak membebani VPS
        source: "/:path*opengraph-image",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000" }],
      },
      {
        // Biarkan Next.js ISR meng-cache di VPS, tapi cegah CDN/edge (DNSCloud) menahan HTML lama
        // yang menunjuk ke hash CSS/JS build sebelumnya (penyebab 404 setelah deploy).
        source: "/((?!_next/static|_next/image|logo|images|brand|hero|api|data|terbaru/feed\\.xml|icon\\.svg|favicon\\.ico|llms\\.txt|sitemap\\.xml|sitemaps|dashboard|admin|checkout|masuk|daftar|lupa-password|tersimpan|.*opengraph-image|.*twitter-image).*)",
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
      // Tangkap 148+ backlink domain lama di /mau-lulus-tes-cpns/ -> /tryout (301 permanen)
      { source: "/mau-lulus-tes-cpns", destination: "/tryout", permanent: true },
      { source: "/mau-lulus-tes-cpns/:path*", destination: "/tryout", permanent: true },
      { source: "/formasi", destination: "/cari", permanent: false },
      { source: "/pelamar", destination: "/statistik", permanent: false },
      { source: "/latihan", destination: "/tryout", permanent: true },
      { source: "/terbaru", destination: "/cari", permanent: true },
      { source: "/terbaru/feed.xml", destination: "/cari", permanent: true },
    ];
  },
};

export default nextConfig;
