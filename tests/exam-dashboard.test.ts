import { afterEach, expect, it, vi } from "vitest";
import { fmtClock } from "@/components/exam/clock";
import { saveMistakesToLocal, type MistakeItem } from "@/components/exam/mistakes";
import { nextTryout, isStandardSkd } from "@/components/dashboard/recommendation";
import type { DashboardPackageItem } from "@/components/dashboard/types";

afterEach(() => vi.unstubAllGlobals());

it("formats the exam countdown at hour and expiry boundaries", () => {
  expect([3600, 3599.9, 59, 0, -1].map(fmtClock)).toEqual(["01:00:00", "59:59", "00:59", "00:00", "00:00"]);
});

it("merges saved mistakes in the existing account namespace without replacing unrelated data", () => {
  const item = (id: string): MistakeItem => ({
    question: {
      id, examType: "SKD", category: "TIU", subTopic: "Numerik", difficulty: "MEDIUM",
      stem: "Tes", options: [], explanation: "Pembahasan", status: "PUBLISHED",
    },
    lastSelected: "A", savedAt: "2026-01-01T00:00:00Z",
  });
  const key = "formasi_mistake_book_v1:a";
  const store = new Map([[key, JSON.stringify([item("old"), item("retry")])], ["formasi_mistake_book_v1:b", "[]"]]);
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => store.get(k),
    setItem: (k: string, value: string) => store.set(k, value),
  });
  const updated = { ...item("retry"), lastSelected: "C" };
  saveMistakesToLocal([updated, item("new")], "a");
  expect(JSON.parse(store.get(key)!)).toEqual([item("old"), updated, item("new")]);
  expect(store.get("formasi_mistake_book_v1:b")).toBe("[]");
});

it("selects an untried open package and skips unavailable packages", () => {
  const pkg = (slug: string, unlocked = true, questionCount = 110): DashboardPackageItem => ({
    id: slug, slug, unlocked, questionCount, title: slug, description: "", examType: "SKD",
    durationMinutes: 100, isFree: false, isScheduled: false,
  });
  const stats = new Map([["done", { count: 1, best: 350, passed: true, latestId: "1" }]]);
  const list = [pkg("locked", false), pkg("empty", true, 0), pkg("done")];
  expect(nextTryout([...list, pkg("next")], stats)?.slug).toBe("next");
  expect(nextTryout(list, stats)).toBeNull();
  expect(nextTryout([{ ...pkg("event"), isScheduled: true }, { ...pkg("started"), sessionExpiry: 1 }], stats)).toBeNull();
  expect(nextTryout([], stats)).toBeNull();
});

it("keeps short diagnostics and SKB out of the 550-point series", () => {
  const attempt = { packageSlug: "paket", answers: Array(110).fill({}) };
  expect(isStandardSkd(attempt)).toBe(true);
  expect(isStandardSkd({ ...attempt, examType: "SKB" })).toBe(false);
  expect(isStandardSkd({ ...attempt, answers: Array(30).fill({}) })).toBe(false);
});
