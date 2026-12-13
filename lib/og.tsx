import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };

type Og = { eyebrow?: string; title: string; subtitle?: string; stat?: { value: string; label: string }; badge?: string; meta?: string[] };

/** OG image: latar putih, aksen merah atas, pola titik, wordmark, meta pill, dan angka besar. */
export function ogImage({ eyebrow, title, subtitle, stat, badge, meta }: Og) {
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
          padding: "56px 64px",
          borderTop: "10px solid #B91C1C",
          background: "#FFFFFF",
          backgroundImage: "radial-gradient(circle at 1px 1px, #E2E8F0 1.5px, transparent 0)",
          backgroundSize: "28px 28px",
          color: "#0F172A",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ display: "flex", flexWrap: "wrap", width: 42, gap: 6 }}>
              {dots.map((d) => (
                <div key={`${d.x}${d.y}`} style={{ width: 10, height: 10, borderRadius: 10, background: d.last ? "#DC2626" : "#64748B" }} />
              ))}
            </div>
            <div style={{ fontSize: 38, fontWeight: 700, letterSpacing: -1 }}>Portal CPNS</div>
            {badge && (
              <div style={{ marginLeft: 12, fontSize: 22, fontWeight: 600, color: "#B91C1C", border: "2px solid #FECACA", borderRadius: 8, padding: "4px 14px", background: "#FEF2F2" }}>
                {badge}
              </div>
            )}
          </div>
          <div style={{ fontSize: 20, color: "#64748B" }}>CASN 2026</div>
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 40 }}>
          <div style={{ display: "flex", flexDirection: "column", maxWidth: 820 }}>
            {eyebrow && <div style={{ fontSize: 26, fontWeight: 600, color: "#64748B", marginBottom: 10 }}>{eyebrow}</div>}
            <div style={{ fontSize: title.length > 48 ? 50 : 62, fontWeight: 700, letterSpacing: -2, lineHeight: 1.06 }}>{title}</div>
            {subtitle && <div style={{ fontSize: 24, color: "#475569", marginTop: 14 }}>{subtitle}</div>}
            {meta && meta.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 22 }}>
                {meta.slice(0, 4).map((m) => (
                  <div
                    key={m}
                    style={{
                      fontSize: 20,
                      fontWeight: 600,
                      color: "#0F172A",
                      background: "#F8FAFC",
                      border: "1.5px solid #E2E8F0",
                      borderRadius: 8,
                      padding: "6px 14px",
                    }}
                  >
                    {m}
                  </div>
                ))}
              </div>
            )}
          </div>
          {stat && (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", background: "#FFFFFF", padding: "8px 0 0 16px" }}>
              <div style={{ fontSize: 108, fontWeight: 700, letterSpacing: -4, lineHeight: 1, color: "#B91C1C" }}>{stat.value}</div>
              <div style={{ fontSize: 26, color: "#64748B", marginTop: 4 }}>{stat.label}</div>
            </div>
          )}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 19, color: "#64748B" }}>
          <span>Situs independen, bukan milik BKN · Data: SSCASN BKN</span>
          <span>portalcpns.com</span>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
