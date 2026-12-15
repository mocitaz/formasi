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

/**
 * Modern Portal CPNS OpenGraph Link Preview (1200×630)
 * Dipakai saat share link di WhatsApp, Threads, X, Telegram, dll.
 */
export function ogImage({ eyebrow, title, subtitle, stat, badge, meta }: Og) {
  const dots: { x: number; y: number; last: boolean }[] = [];
  for (let y = 0; y < 3; y++) {
    for (let x = 0; x < 3; x++) {
      dots.push({ x, y, last: x === 2 && y === 2 });
    }
  }

  const titleSize = title.length > 56 ? 44 : title.length > 38 ? 52 : 60;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#FAF9F7",
          backgroundImage:
            "radial-gradient(circle at 88% 18%, rgba(254, 202, 202, 0.55) 0%, rgba(250, 249, 247, 0) 55%), radial-gradient(circle at 10% 82%, rgba(226, 232, 240, 0.65) 0%, rgba(250, 249, 247, 0) 55%)",
          color: "#0F172A",
          fontFamily: "sans-serif",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Top Crimson Accent Line */}
        <div
          style={{
            width: "100%",
            height: 8,
            background: "linear-gradient(90deg, #991B1B 0%, #DC2626 55%, #EF4444 100%)",
            display: "flex",
          }}
        />

        {/* Main Content Area */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "42px 64px 36px",
          }}
        >
          {/* Header Row */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <div style={{ display: "flex", flexWrap: "wrap", width: 38, gap: 5 }}>
                {dots.map((d) => (
                  <div
                    key={`${d.x}${d.y}`}
                    style={{
                      width: 9,
                      height: 9,
                      borderRadius: 9,
                      background: d.last ? "#DC2626" : "#475569",
                    }}
                  />
                ))}
              </div>
              <div style={{ display: "flex", flexDirection: "column" }}>
                <div style={{ fontSize: 30, fontWeight: 800, letterSpacing: -0.8, color: "#0F172A", lineHeight: 1.05 }}>
                  Portal CPNS
                </div>
                <div style={{ fontSize: 15, fontWeight: 600, color: "#64748B", marginTop: 2 }}>
                  Formasi, Jadwal &amp; Simulasi CAT
                </div>
              </div>

              {badge && (
                <div
                  style={{
                    marginLeft: 10,
                    fontSize: 18,
                    fontWeight: 700,
                    color: "#DC2626",
                    background: "#FEF2F2",
                    border: "1.5px solid #FECACA",
                    borderRadius: 999,
                    padding: "6px 18px",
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
                fontSize: 18,
                fontWeight: 700,
                color: "#0F172A",
                background: "#FFFFFF",
                border: "1.5px solid rgba(15, 23, 42, 0.08)",
                borderRadius: 999,
                padding: "8px 20px",
              }}
            >
              <div style={{ width: 8, height: 8, borderRadius: 8, background: "#DC2626" }} />
              <span>CASN 2026</span>
            </div>
          </div>

          {/* Center Hero Row */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 40, margin: "auto 0" }}>
            <div style={{ display: "flex", flexDirection: "column", flex: 1, maxWidth: stat ? 760 : 1040 }}>
              {eyebrow && (
                <div
                  style={{
                    fontSize: 20,
                    fontWeight: 700,
                    color: "#DC2626",
                    letterSpacing: 0.4,
                    marginBottom: 12,
                  }}
                >
                  {eyebrow}
                </div>
              )}
              <div
                style={{
                  fontSize: titleSize,
                  fontWeight: 800,
                  letterSpacing: -1.8,
                  lineHeight: 1.08,
                  color: "#0F172A",
                }}
              >
                {title}
              </div>
              {subtitle && (
                <div style={{ fontSize: 23, fontWeight: 500, color: "#475569", marginTop: 16, lineHeight: 1.35 }}>
                  {subtitle}
                </div>
              )}

              {meta && meta.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 22 }}>
                  {meta.slice(0, 4).map((m) => (
                    <div
                      key={m}
                      style={{
                        fontSize: 18,
                        fontWeight: 600,
                        color: "#0F172A",
                        background: "#FFFFFF",
                        border: "1.5px solid rgba(15, 23, 42, 0.08)",
                        borderRadius: 12,
                        padding: "7px 16px",
                      }}
                    >
                      {m}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {stat && (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  minWidth: 270,
                  padding: "28px 32px",
                  borderRadius: 28,
                  background: "linear-gradient(145deg, #DC2626 0%, #B91C1C 100%)",
                  color: "#FFFFFF",
                  boxShadow: "0 22px 44px -16px rgba(185, 28, 28, 0.45)",
                }}
              >
                <div style={{ fontSize: 16, fontWeight: 700, color: "#FEE2E2", letterSpacing: 1, textTransform: "uppercase" }}>
                  Total Tersedia
                </div>
                <div style={{ fontSize: 78, fontWeight: 800, letterSpacing: -3, lineHeight: 1, marginTop: 12 }}>
                  {stat.value}
                </div>
                <div style={{ fontSize: 22, fontWeight: 600, color: "#FEE2E2", marginTop: 8 }}>
                  {stat.label}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Crisp Brand Footer Bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "20px 64px",
            background: "#FFFFFF",
            borderTop: "1.5px solid rgba(15, 23, 42, 0.06)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 18, color: "#64748B", fontWeight: 600 }}>
            <span style={{ color: "#0F172A", fontWeight: 800 }}>
              <span style={{ color: "#DC2626" }}>#</span>WaktunyaCPNS
            </span>
            <span>·</span>
            <span>Platform independen persiapan seleksi CPNS 2026</span>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontSize: 19,
              fontWeight: 700,
              color: "#FFFFFF",
              background: "#0F172A",
              padding: "8px 20px",
              borderRadius: 999,
            }}
          >
            portalcpns.com
          </div>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
