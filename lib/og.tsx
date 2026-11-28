import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };

type Og = { eyebrow?: string; title: string; subtitle?: string; stat?: { value: string; label: string }; badge?: string };

/** OG image: latar putih, pola titik, wordmark, angka besar. */
export function ogImage({ eyebrow, title, subtitle, stat, badge }: Og) {
  const dots = [];
  for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) dots.push({ x, y, last: x === 2 && y === 2 });
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 64,
          background: "#FFFFFF",
          backgroundImage: "radial-gradient(circle at 1px 1px, #E2E8F0 1.5px, transparent 0)",
          backgroundSize: "28px 28px",
          color: "#0F172A",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ display: "flex", flexWrap: "wrap", width: 42, gap: 6 }}>
            {dots.map((d) => (
              <div key={`${d.x}${d.y}`} style={{ width: 10, height: 10, borderRadius: 10, background: d.last ? "#DC2626" : "#64748B" }} />
            ))}
          </div>
          <div style={{ fontSize: 38, fontWeight: 700, letterSpacing: -1 }}>formasi</div>
          {badge && (
            <div style={{ marginLeft: 16, fontSize: 22, color: "#64748B", border: "2px solid #E2E8F0", borderRadius: 8, padding: "4px 12px", background: "#FFFFFF" }}>
              {badge}
            </div>
          )}
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 40 }}>
          <div style={{ display: "flex", flexDirection: "column", maxWidth: 820 }}>
            {eyebrow && <div style={{ fontSize: 28, color: "#64748B", marginBottom: 12 }}>{eyebrow}</div>}
            <div style={{ fontSize: title.length > 48 ? 54 : 66, fontWeight: 700, letterSpacing: -2, lineHeight: 1.05 }}>{title}</div>
            {subtitle && <div style={{ fontSize: 28, color: "#64748B", marginTop: 18 }}>{subtitle}</div>}
          </div>
          {stat && (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", background: "#FFFFFF", padding: "8px 0 0 16px" }}>
              <div style={{ fontSize: 112, fontWeight: 700, letterSpacing: -4, lineHeight: 1 }}>{stat.value}</div>
              <div style={{ fontSize: 28, color: "#64748B" }}>{stat.label}</div>
            </div>
          )}
        </div>
        <div style={{ display: "flex", fontSize: 20, color: "#64748B" }}>Situs independen, bukan milik BKN · Data: SSCASN BKN</div>
      </div>
    ),
    OG_SIZE,
  );
}
