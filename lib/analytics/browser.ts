// ID acak khusus statistik situs. Tidak memakai token masuk atau data profil.
export const VISITOR_COOKIE = "pcpns_visit";
export function ensureVisitorCookie() {
  try {
    if (document.cookie.split("; ").some(v => v.startsWith(VISITOR_COOKIE + "="))) return;
    document.cookie = VISITOR_COOKIE + "=" + crypto.randomUUID() +
      "; Path=/; Max-Age=7776000; SameSite=Lax" + (location.protocol === "https:" ? "; Secure" : "");
  } catch {
    // Tanpa cookie, statistik trafik harian tetap berjalan.
  }
}

export function sendInteraction(event: "formasi_search" | "score_report_viewed" | "pricing_viewed", attemptId?: string) {
  ensureVisitorCookie();
  void fetch("/api/analytics/track", {
    method: "POST", headers: { "Content-Type": "application/json" }, keepalive: true,
    body: JSON.stringify({ path: location.pathname, event, attemptId }),
  }).catch(() => {});
}
