import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };

type Og = {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  stat?: { value: string; label: string };
  badge?: string;
  meta?: string[];
};

let cachedHeroBgUri: string | null = null;

const MAX_OG_CACHE = 40;
const OG_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const MAX_CONCURRENT_OG = 2;

const ogBufferCache = new Map<string, { buf: ArrayBuffer; expiresAt: number }>();
const ogInFlight = new Map<string, Promise<ArrayBuffer>>();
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

function pngResponse(buf: ArrayBuffer): Response {
  return new Response(buf, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000",
    },
  });
}

function getHeroBgDataUri(): string {
  if (cachedHeroBgUri) return cachedHeroBgUri;
  const p = path.join(process.cwd(), "public", "brand", "og-hero-bg.jpg");
  const buf = fs.readFileSync(p);
  cachedHeroBgUri = `data:image/jpeg;base64,${buf.toString("base64")}`;
  return cachedHeroBgUri;
}

/**
 * OpenGraph Link Preview (1200×630) bergaya Hero Landing Page Portal CPNS.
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
    return pngResponse(cached.buf);
  }

  let pending = ogInFlight.get(key);
  if (!pending) {
    pending = withOgSlot(async () => {
      const res = renderOgImageResponse(input);
      const buf = await res.arrayBuffer();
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
  return pngResponse(buf);
}

function renderOgImageResponse({ eyebrow, title, subtitle, stat, badge, meta }: Og) {
  const heroBg = getHeroBgDataUri();
  const dots: { x: number; y: number; last: boolean }[] = [];
  for (let y = 0; y < 3; y++) {
    for (let x = 0; x < 3; x++) {
      dots.push({ x, y, last: x === 2 && y === 2 });
    }
  }

  const titleSize = title.length > 56 ? 42 : title.length > 36 ? 50 : 56;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          position: "relative",
          overflow: "hidden",
          background: "#0B295E",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        {/* Full-bleed Landing Page Hero Background Photo */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={heroBg}
          alt=""
          width={1200}
          height={630}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: "center bottom",
          }}
        />

        {/* Signature Landing Page Hero Atmospheric Scrim (tajam di langit atas, cerah di wajah bawah) */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            background:
              "linear-gradient(180deg, rgba(10, 48, 108, 0.72) 0%, rgba(12, 56, 122, 0.52) 48%, rgba(11, 15, 25, 0.28) 84%, rgba(11, 15, 25, 0.45) 100%)",
            display: "flex",
          }}
        />

        {/* Foreground Content — Centered Landing Page Hero Layout */}
        <div
          style={{
            position: "relative",
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "36px 56px 40px",
            textAlign: "center",
          }}
        >
          {/* Top Brand Bar */}
          <div style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ display: "flex", flexWrap: "wrap", width: 34, gap: 4.5 }}>
                {dots.map((d) => (
                  <div
                    key={`${d.x}${d.y}`}
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 8,
                      background: d.last ? "#EF4444" : "#FFFFFF",
                    }}
                  />
                ))}
              </div>
              <div style={{ fontSize: 25, fontWeight: 800, letterSpacing: -0.5, color: "#FFFFFF" }}>
                Portal CPNS
              </div>
              {badge && (
                <div
                  style={{
                    marginLeft: 6,
                    fontSize: 16,
                    fontWeight: 700,
                    color: "#FFFFFF",
                    background: "rgba(220, 38, 38, 0.92)",
                    borderRadius: 999,
                    padding: "4px 14px",
                  }}
                >
                  {badge}
                </div>
              )}
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                fontSize: 16,
                fontWeight: 700,
                color: "#FFFFFF",
                background: "rgba(255, 255, 255, 0.16)",
                border: "1px solid rgba(255, 255, 255, 0.3)",
                borderRadius: 999,
                padding: "6px 16px",
              }}
            >
              <div style={{ width: 7, height: 7, borderRadius: 7, background: "#EF4444" }} />
              <span>CASN 2026</span>
            </div>
          </div>

          {/* Upper-Center Hero Typography (Di Area Langit, Wajah di Bawah Tetap Bersih) */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", maxWidth: 940, marginTop: -46, marginBottom: 42 }}>
            {eyebrow && (
              <div
                style={{
                  fontSize: 18,
                  fontWeight: 700,
                  color: "#FECACA",
                  letterSpacing: 0.3,
                  marginBottom: 10,
                }}
              >
                {eyebrow}
              </div>
            )}

            <div
              style={{
                fontSize: titleSize,
                fontWeight: 800,
                letterSpacing: -1.6,
                lineHeight: 1.08,
                color: "#FFFFFF",
                textShadow: "0 2px 18px rgba(11, 15, 25, 0.32)",
              }}
            >
              {title}
            </div>

            {(subtitle || stat) && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexWrap: "wrap",
                  gap: 12,
                  marginTop: 14,
                  fontSize: 21,
                  fontWeight: 500,
                  color: "rgba(255, 255, 255, 0.92)",
                }}
              >
                {stat && (
                  <span
                    style={{
                      background: "rgba(15, 23, 42, 0.65)",
                      border: "1px solid rgba(255, 255, 255, 0.25)",
                      borderRadius: 999,
                      padding: "4px 16px",
                      fontSize: 18,
                      fontWeight: 700,
                      color: "#FFFFFF",
                    }}
                  >
                    {stat.value} {stat.label}
                  </span>
                )}
                {subtitle && <span>{subtitle}</span>}
              </div>
            )}

            {meta && meta.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 8, marginTop: 14 }}>
                {meta.slice(0, 4).map((m) => (
                  <div
                    key={m}
                    style={{
                      fontSize: 16,
                      fontWeight: 600,
                      color: "#FFFFFF",
                      background: "rgba(255, 255, 255, 0.16)",
                      border: "1px solid rgba(255, 255, 255, 0.26)",
                      borderRadius: 999,
                      padding: "5px 14px",
                    }}
                  >
                    {m}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bottom-Center Hero CTA Pills (Persis Hero Landing Page) */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 12, marginTop: 18 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "#A6333C",
                color: "#FFFFFF",
                fontSize: 17,
                fontWeight: 700,
                padding: "11px 26px",
                borderRadius: 999,
                boxShadow: "0 12px 26px -8px rgba(220, 38, 38, 0.65)",
              }}
            >
              Mulai Tryout Gratis
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "rgba(255, 255, 255, 0.94)",
                color: "#0F172A",
                fontSize: 17,
                fontWeight: 700,
                padding: "11px 26px",
                borderRadius: 999,
              }}
            >
              portalcpns.com
            </div>
          </div>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
