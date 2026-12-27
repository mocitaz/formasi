import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isCopyCombo, watchViolations, type ViolationKind } from "@/components/exam/violations";

function setup() {
  const win = Object.assign(new EventTarget(), {
    setTimeout: (fn: () => void, ms: number) => setTimeout(fn, ms), clearTimeout: (id: number) => clearTimeout(id), navigator: {},
  });
  const doc = Object.assign(new EventTarget(), { hidden: false, focused: true, hasFocus() { return this.focused; } });
  const seen: ViolationKind[] = [];
  const shield: boolean[] = [];
  const stop = watchViolations(win as unknown as Window, doc as unknown as Document, { report: (k) => seen.push(k), shield: (on) => shield.push(on) });
  const fire = (type: string, props: object = {}) => win.dispatchEvent(Object.assign(new Event(type), props));
  const hidden = (on: boolean) => { doc.hidden = on; doc.dispatchEvent(new Event("visibilitychange")); };
  const cmdShift = () => { fire("keydown", { key: "Meta", metaKey: true }); fire("keydown", { key: "Shift", metaKey: true, shiftKey: true }); };
  return { win, doc, seen, shield, stop, fire, hidden, cmdShift };
}

describe("deteksi pelanggaran ujian", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it("menghitung satu kepergian sekali walau blur dan hidden sama-sama menyala", () => {
    const t = setup();
    t.doc.focused = false; t.fire("blur"); t.hidden(true); vi.advanceTimersByTime(2000);
    expect(t.seen).toEqual(["leave"]);
    t.doc.focused = true; t.hidden(false); t.fire("focus");
    t.hidden(true);
    expect(t.seen).toEqual(["leave", "leave"]);
  });

  it("menghitung pindah aplikasi yang tidak menutupi browser", () => {
    const t = setup();
    t.doc.focused = false; t.fire("blur"); vi.advanceTimersByTime(300);
    expect(t.seen).toEqual(["leave"]);
  });

  it("mengabaikan fokus yang hanya berkedip", () => {
    const t = setup();
    t.fire("blur"); vi.advanceTimersByTime(300);
    expect(t.seen).toEqual([]);
  });

  it("menghitung PrintScreen sekali untuk keydown dan keyup", () => {
    const t = setup();
    t.fire("keydown", { key: "PrintScreen" }); t.fire("keyup", { key: "PrintScreen" });
    expect(t.seen).toEqual(["screenshot"]);
  });

  it("mengenali Cmd+Shift+4 yang angkanya ditelan macOS dan menutup soal selama ditekan", () => {
    const t = setup();
    t.cmdShift();
    expect(t.shield).toEqual([true]);
    t.fire("keyup", { key: "Shift", metaKey: true }); t.fire("keyup", { key: "Meta" });
    expect(t.seen).toEqual(["screenshot"]);
    expect(t.shield).toEqual([true, false]);
  });

  it("mengenali Win+Shift+S sebagai tangkapan layar, bukan pindah aplikasi", () => {
    const t = setup();
    t.cmdShift(); t.doc.focused = false; t.fire("blur"); vi.advanceTimersByTime(300);
    expect(t.seen).toEqual(["screenshot"]);
  });

  it("tidak menuduh kombinasi lain seperti Cmd+Shift+T", () => {
    const t = setup();
    t.cmdShift(); t.fire("keydown", { key: "t", code: "KeyT", metaKey: true, shiftKey: true }); t.fire("keyup", { key: "Shift" });
    expect(t.seen).toEqual([]);
    expect(t.shield.at(-1)).toBe(false);
  });

  it("mengenali usapan tiga jari, bukan cubitan dua jari", () => {
    const t = setup();
    t.fire("touchstart", { touches: [1, 2] });
    expect(t.seen).toEqual([]);
    t.fire("touchstart", { touches: [1, 2, 3] });
    expect(t.seen).toEqual(["screenshot"]);
  });

  it("berhenti mencatat setelah ujian selesai", () => {
    const t = setup();
    t.stop(); t.hidden(true); t.fire("keydown", { key: "PrintScreen" });
    expect(t.seen).toEqual([]);
  });

  it("memisahkan pintasan menyalin dari pintasan menjawab", () => {
    const k = (key: string, mod = {}) => isCopyCombo({ key, ctrlKey: false, metaKey: false, shiftKey: false, ...mod });
    expect([k("c"), k("a"), k("r", { ctrlKey: true }), k("i", { ctrlKey: true }), k("Shift", { ctrlKey: true })]).toEqual([false, false, false, false, false]);
    expect([k("c", { ctrlKey: true }), k("p", { metaKey: true }), k("I", { ctrlKey: true, shiftKey: true }), k("F12")]).toEqual([true, true, true, true]);
  });
});
