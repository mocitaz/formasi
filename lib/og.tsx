import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";

export const OG_SIZE = { width: 1200, height: 630 };

export const OG_TYPE = "image/jpeg";

type Og = {
  eyebrow?: string;
  title: string;
  subtitle?: string;
};

let cachedHeroBgUri: string | null = null;

const MAX_OG_CACHE = 40;
const OG_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const MAX_CONCURRENT_OG = 2;

const ogBufferCache = new Map<string, { buf: Uint8Array<ArrayBuffer>; expiresAt: number }>();
const ogInFlight = new Map<string, Promise<Uint8Array<ArrayBuffer>>>();
let ogActiveCount = 0;
const ogWaitQueue: (() => void)[] = [];

async function withOgSlot<T>(fn: () => Promise<T>): Promise<T> {
  if (ogActiveCount >= MAX_CONCURRENT_OG) {
    await new Promise<void>((resolve) => ogWaitQueue.push(resolve));
  }
  ogActiveCount += 1;
  try {
    return await fn();
  } finally {
    ogActiveCount -= 1;
    const next = ogWaitQueue.shift();
    if (next) next();
  }
}

function imageResponse(buf: Uint8Array<ArrayBuffer>): Response {
  return new Response(buf, {
    headers: {
      "Content-Type": OG_TYPE,
      "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000",
    },
  });
}

function getHeroBgDataUri(): string {
  cachedHeroBgUri ??= `data:image/jpeg;base64,${fs.readFileSync(path.join(process.cwd(), "public", "brand", "og-hero-bg.jpg")).toString("base64")}`;
  return cachedHeroBgUri;
}

let cachedFonts: { name: string; data: Buffer; weight: 500 | 700 }[] | null = null;

function getFonts() {
  cachedFonts ??= ([500, 700] as const).map((weight) => ({
    name: "Jakarta",
    data: fs.readFileSync(path.join(process.cwd(), "public", "fonts", "dokumen", `sans-${weight}.ttf`)),
    weight,
  }));
  return cachedFonts;
}

/**
 * Gambar pratinjau tautan (1200×630): foto hero beranda, teks di langit, wajah tetap bersih.
 * Dilengkapi in-memory LRU cache, single-flight dedup (anti stampede crawler Threads/WA),
 * dan batas konkurensi (maks 2 render serentak) agar CPU & RAM VPS tetap adem.
 */
export async function ogImage(input: Og): Promise<Response> {
  const key = JSON.stringify(input);
  const now = Date.now();
  const cached = ogBufferCache.get(key);
  if (cached && cached.expiresAt > now) {
    // Refresh urutan LRU
    ogBufferCache.delete(key);
    ogBufferCache.set(key, cached);
    return imageResponse(cached.buf);
  }

  let pending = ogInFlight.get(key);
  if (!pending) {
    pending = withOgSlot(async () => {
      const res = renderOgImageResponse(input);
      // WhatsApp sering melewatkan gambar besar; JPEG sekitar seperlima ukuran PNG
      const buf = new Uint8Array(await sharp(Buffer.from(await res.arrayBuffer())).jpeg({ quality: 86, mozjpeg: true }).toBuffer());
      if (ogBufferCache.size >= MAX_OG_CACHE) {
        const oldestKey = ogBufferCache.keys().next().value;
        if (oldestKey !== undefined) ogBufferCache.delete(oldestKey);
      }
      ogBufferCache.set(key, { buf, expiresAt: Date.now() + OG_CACHE_TTL_MS });
      return buf;
    }).finally(() => {
      ogInFlight.delete(key);
    });
    ogInFlight.set(key, pending);
  }

  const buf = await pending;
  return imageResponse(buf);
}

function renderOgImageResponse({ eyebrow, title, subtitle }: Og) {
  // Halaman detail punya baris tambahan di atas judul, jadi judulnya lebih kecil supaya teks berhenti sebelum wajah
  const titleSize = !eyebrow ? 60 : title.length > 76 ? 36 : title.length > 32 ? 44 : 56;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", color: "#FFFFFF", fontFamily: "Jakarta", fontWeight: 500 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={getHeroBgDataUri()} alt="" width={1200} height={630} style={{ position: "absolute", top: 0, left: 0 }} />
        {/* Peneduh langit yang sama dengan hero beranda, supaya teks putih terbaca */}
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", display: "flex", background: "linear-gradient(180deg, rgba(10, 48, 108, 0.74) 0%, rgba(12, 56, 122, 0.56) 36%, rgba(12, 56, 122, 0.08) 62%, rgba(11, 15, 25, 0.12) 100%)" }} />

        <div style={{ position: "relative", width: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", padding: "38px 90px 44px", textAlign: "center" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ display: "flex", flexWrap: "wrap", width: 28, gap: 3.5 }}>
                {Array.from({ length: 9 }, (_, i) => (
                  <div key={i} style={{ width: 7, height: 7, borderRadius: 7, background: i === 8 ? "#F87171" : "#FFFFFF" }} />
                ))}
              </div>
              <div style={{ fontSize: 25, fontWeight: 700, letterSpacing: -0.6 }}>Portal CPNS</div>
            </div>
            {eyebrow && <div style={{ marginTop: 18, marginBottom: -14, fontSize: 21, color: "rgba(255,255,255,0.88)" }}>{eyebrow}</div>}
            <div style={{ marginTop: 22, display: "flex", flexDirection: "column", alignItems: "center", textWrap: "balance", fontSize: titleSize, fontWeight: 700, letterSpacing: titleSize * -0.035, lineHeight: 1.1 }}>
              {title.split("\n").map((line) => <div key={line}>{line}</div>)}
            </div>
            {subtitle && <div style={{ display: "block", marginTop: eyebrow ? 12 : 16, maxWidth: 530, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: eyebrow ? 22 : 24, letterSpacing: -0.3, color: "rgba(255,255,255,0.94)" }}>{subtitle}</div>}
          </div>
          <div style={{ display: "flex", background: "#FFFFFF", color: "#8F2B34", fontSize: 24, fontWeight: 700, letterSpacing: -0.4, padding: "13px 32px", borderRadius: 999 }}>portalcpns.com</div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: getFonts() },
  );
}
