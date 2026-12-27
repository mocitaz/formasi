import type { Metadata, Viewport } from "next";
import Script from "next/script";
import localFont from "next/font/local";
import { GeistMono } from "geist/font/mono";

// Font disimpan di repo supaya build tidak bergantung pada Google Fonts
const plusJakarta = localFont({
  src: "./fonts/plus-jakarta-sans-latin.woff2",
  weight: "400 800",
  variable: "--font-plus-jakarta",
  display: "swap",
});
/** Huruf beraksen seperti Ŷ, hanya diunduh bila muncul di halaman. */
const plusJakartaExt = localFont({
  src: "./fonts/plus-jakarta-sans-latin-ext.woff2",
  weight: "400 800",
  variable: "--font-plus-jakarta-ext",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0100-0130, U+0132-0151, U+0154-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF" }],
});
import { PageViewTracker } from "@/components/PageViewTracker";
import { SiteChrome } from "@/components/SiteChrome";
import { JsonLd } from "@/components/ui";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — Simulasi CAT, Jadwal & Formasi CPNS 2026`,
    template: `%s | ${SITE_NAME}`,
  },
  description: `Cari formasi CPNS 2026 per jurusan & instansi, pantau jadwal & edaran resmi, serta simulasi CAT SKD & SKB gratis di ${SITE_NAME} (portalcpns.com).`,
  keywords: [
    "PortalCPNS",
    "portalcpns.com",
    "Portal CPNS",
    "CPNS 2026",
    "formasi CPNS 2026",
    "jadwal CPNS 2026",
    "tryout CPNS 2026",
    "simulasi CAT CPNS 2026",
    "latihan soal SKD CPNS 2026",
    "passing grade SKD 2026",
    "surat edaran CPNS 2026",
    "lowongan CPNS 2026",
    "SKB CPNS 2026",
    "Portal CPNS",
  ],
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "id_ID",
  },
  twitter: {
    card: "summary_large_image",
  },
  // Canonical sengaja tidak diwariskan dari layout: halaman tanpa canonical akan dianggap duplikat beranda
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } }
    : {}),
};

export const viewport: Viewport = { themeColor: "#ffffff", width: "device-width", initialScale: 1 };

const GLOBAL_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      alternateName: ["PortalCPNS", "portalcpns.com", "Portal CPNS 2026"],
      url: SITE_URL,
      logo: `${SITE_URL}/icon.svg`,
      sameAs: ["https://www.instagram.com/dariportalcpns", "https://www.threads.com/@dariportalcpns"],
      description:
        "PortalCPNS (portalcpns.com) adalah platform belajar independen untuk pencarian formasi CPNS 2026, jadwal seleksi, rangkuman surat edaran instansi, dan simulasi CAT SKD/SKB.",
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: SITE_NAME,
      alternateName: ["PortalCPNS", "portalcpns.com"],
      url: SITE_URL,
      inLanguage: "id-ID",
      publisher: { "@id": `${SITE_URL}/#organization` },
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: `${SITE_URL}/cari?q={search_term_string}`,
        },
        "query-input": "required name=search_term_string",
      },
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const gaId = process.env.NEXT_PUBLIC_GA_ID?.trim();
  return (
    <html lang="id" data-scroll-behavior="smooth" className={`${plusJakarta.variable} ${plusJakartaExt.variable} ${GeistMono.variable}`}>
      <body className="min-h-dvh flex flex-col antialiased">
        <JsonLd data={GLOBAL_JSON_LD} />
        {gaId && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${gaId}', { anonymize_ip: true });`}
            </Script>
          </>
        )}
        <a
          href="#konten"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-ink focus:px-3 focus:py-2 focus:text-sm focus:text-white"
        >
          Lewati ke konten
        </a>
        <PageViewTracker />
        <SiteChrome>{children}</SiteChrome>
      </body>
    </html>
  );
}
