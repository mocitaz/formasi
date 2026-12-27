/** Pelanggaran Simulasi Ketat yang dicatat ruang ujian. */
export type ViolationKind = "leave" | "screenshot" | "copy";

type Guard = {
  report: (kind: ViolationKind) => void;
  /** Soal ditutup sebentar selagi tombol tangkapan layar ditekan. */
  shield: (on: boolean) => void;
};

const MODIFIERS = new Set(["Meta", "Shift", "Control", "Alt"]);

/** Kombinasi menyalin, menyimpan, mencetak, dan alat pengembang. */
export function isCopyCombo(e: Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey" | "shiftKey">) {
  const key = e.key.toLowerCase();
  const mod = e.ctrlKey || e.metaKey;
  return e.key === "F12" || (mod && "cxapus".includes(key)) || (mod && e.shiftKey && "ij".includes(key));
}

/**
 * Mendeteksi peserta yang meninggalkan layar ujian (tab, jendela, atau aplikasi lain) dan tangkapan layar.
 * Browser tidak memberi tahu soal tangkapan layar, jadi yang dikenali adalah tombolnya: PrintScreen,
 * Cmd+Shift+3/4/5, Win+Shift+S, dan usapan tiga jari. Tombol fisik ponsel tidak bisa dideteksi.
 */
export function watchViolations(win: Window, doc: Document, { report, shield }: Guard): () => void {
  let away = false;
  let armed = false;
  let blurTimer = 0;
  let lastShot = -Infinity;

  const disarm = () => {
    if (armed) shield(false);
    armed = false;
  };
  const shot = () => {
    disarm();
    const now = Date.now();
    // PrintScreen bisa datang sebagai keydown lalu keyup; keduanya satu kejadian
    if (now - lastShot > 1000) report("screenshot");
    lastShot = now;
  };
  // Satu kepergian dihitung sekali walau blur dan visibilitychange sama-sama menyala
  const leave = () => {
    win.clearTimeout(blurTimer);
    if (away) return;
    away = true;
    if (armed) shot(); // Win+Shift+S membuka alat potong layar di atas browser
    else if (Date.now() - lastShot > 1500) report("leave");
  };
  const back = () => {
    win.clearTimeout(blurTimer);
    away = false;
  };

  const onVisibility = () => (doc.hidden ? leave() : back());
  // Jeda singkat: fokus yang hanya berkedip (misalnya saat masuk layar penuh) bukan pelanggaran
  const onBlur = () => {
    win.clearTimeout(blurTimer);
    blurTimer = win.setTimeout(() => { if (doc.hidden || !doc.hasFocus()) leave(); }, 250);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.repeat) return;
    if (e.key === "PrintScreen") return shot();
    if (MODIFIERS.has(e.key)) {
      if (e.metaKey && e.shiftKey && !armed) {
        armed = true;
        shield(true);
      }
      return;
    }
    const systemShot = e.metaKey && e.shiftKey && (/^Digit[3-6]$/.test(e.code) || e.code === "KeyS");
    if (systemShot || (e.ctrlKey && e.shiftKey && e.code === "KeyS")) return shot();
    disarm(); // kombinasi lain, misalnya Cmd+Shift+T
  };
  const onKeyUp = (e: KeyboardEvent) => {
    if (e.key === "PrintScreen") {
      // Gambar di papan klip ditimpa selagi masih bisa
      win.navigator.clipboard?.writeText("").catch(() => {});
      return shot();
    }
    // macOS menelan angka 3/4/5, jadi yang tersisa hanya Cmd+Shift yang dilepas tanpa tombol lain
    if (armed && (e.key === "Meta" || e.key === "Shift")) shot();
  };
  const onTouch = (e: TouchEvent) => { if (e.touches.length >= 3) shot(); };
  const onPrint = () => report("copy");

  doc.addEventListener("visibilitychange", onVisibility);
  win.addEventListener("blur", onBlur);
  win.addEventListener("focus", back);
  win.addEventListener("keydown", onKeyDown, { capture: true });
  win.addEventListener("keyup", onKeyUp, { capture: true });
  win.addEventListener("touchstart", onTouch, { passive: true });
  win.addEventListener("beforeprint", onPrint);
  return () => {
    win.clearTimeout(blurTimer);
    disarm();
    doc.removeEventListener("visibilitychange", onVisibility);
    win.removeEventListener("blur", onBlur);
    win.removeEventListener("focus", back);
    win.removeEventListener("keydown", onKeyDown, { capture: true });
    win.removeEventListener("keyup", onKeyUp, { capture: true });
    win.removeEventListener("touchstart", onTouch);
    win.removeEventListener("beforeprint", onPrint);
  };
}
