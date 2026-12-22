import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST } from "@/app/api/chat/route";
import { chatMetrics } from "@/lib/chat/runtime";
import { searchFormasiList } from "@/lib/chat/search";
import { getDataset } from "@/lib/data";
import { recordChatInsight } from "@/lib/chat/insights";
import { normalizeFormasi } from "@/lib/normalize";
import { FIXTURE_RAW } from "./fixtures";

vi.mock("@/lib/auth/session", () => ({ getCurrentUser: async () => null }));
vi.mock("@/lib/cache/store", () => ({ clientIp: () => "uji", checkRateLimitAsync: async () => ({ allowed: true }) }));
vi.mock("@/lib/chat/insights", () => ({ recordChatInsight: vi.fn() }));
vi.mock("@/lib/data", () => ({ getDataset: vi.fn() }));
const list = FIXTURE_RAW.map(r => normalizeFormasi(r, { now: "2026-10-01T00:00:00Z" }));
const send = (signal?: AbortSignal) => POST(new Request("https://contoh.id/api/chat", {
  method: "POST", signal, body: JSON.stringify({ messages: [{ role: "user", content: "Cari formasi" }] }),
}));
const line = (obj: unknown) => "data: " + JSON.stringify(obj) + "\n\n";
const answer = line({ choices: [{ delta: { content: "Berhasil" } }] });
const end = "data: [DONE]\n\n";
const fetchAI = vi.fn<typeof fetch>();
const pending = (_url: unknown, init?: RequestInit) => new Promise<Response>((_, reject) => {
  init!.signal!.addEventListener("abort", () => reject(new Error("aborted")), { once: true });
});

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv("GEMINI_API_KEY", "");
  vi.stubEnv("OPENAI_API_KEY", "uji");
  vi.stubEnv("OPENAI_MODEL", "model-uji");
  vi.stubEnv("ZOEY_MAX_STREAMS", "1");
  vi.stubGlobal("fetch", fetchAI);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetAllMocks();
  expect(chatMetrics().active).toBe(0);
});

it("membatasi chat lintas peserta dan melepas slot saat koneksi pengguna putus", async () => {
  const before = chatMetrics();
  fetchAI.mockImplementation(pending);
  const client = new AbortController();
  const first = await send(client.signal);
  const denied = await send();
  expect(denied.status).toBe(503);
  expect(denied.headers.get("Retry-After")).toBe("5");
  expect(fetchAI).toHaveBeenCalledTimes(1);
  client.abort();
  expect(await first.text()).toBe("");
  expect(fetchAI.mock.calls[0][1]?.signal?.aborted).toBe(true);
  expect(chatMetrics()).toMatchObject({ rejected: before.rejected + 1, cancelled: before.cancelled + 1, errors: before.errors });
  fetchAI.mockResolvedValueOnce(new Response(answer + end));
  expect(await (await send()).text()).toContain("event: done");
});

it("membatalkan reader dan upstream saat chat ditutup di tengah streaming", async () => {
  const cancel = vi.fn();
  fetchAI.mockResolvedValue(new Response(new ReadableStream({
    start(c) { c.enqueue(new TextEncoder().encode(answer)); }, cancel,
  })));
  const reader = (await send()).body!.getReader();
  expect(new TextDecoder().decode((await reader.read()).value)).toContain("Berhasil");
  await reader.cancel();
  expect(cancel).toHaveBeenCalledOnce();
  expect(fetchAI.mock.calls[0][1]?.signal?.aborted).toBe(true);
  expect(recordChatInsight).not.toHaveBeenCalled();
});

it.each(["koneksi", "stream", "total"])("menghentikan permintaan saat batas %s tercapai", async kind => {
  const before = chatMetrics();
  let sink!: ReadableStreamDefaultController<Uint8Array>;
  if (kind === "koneksi") fetchAI.mockImplementation(pending);
  else fetchAI.mockResolvedValue(new Response(new ReadableStream({ start(c) { sink = c; } })));
  const output = (await send()).text();
  if (kind === "total") {
    for (let i = 0; i < 5; i++) {
      await vi.advanceTimersByTimeAsync(10_000);
      sink.enqueue(new TextEncoder().encode(answer));
    }
  }
  await vi.advanceTimersByTimeAsync(kind === "stream" ? 14_999 : 9_999);
  expect(chatMetrics().active).toBe(1);
  await vi.advanceTimersByTimeAsync(1);
  expect(await output).toContain("terlalu lama");
  expect(fetchAI.mock.calls[0][1]?.signal?.aborted).toBe(true);
  expect(chatMetrics()).toMatchObject({ errors: before.errors + 1, timeouts: before.timeouts + 1 });
  expect(fetchAI).toHaveBeenCalledOnce();
  expect(vi.getTimerCount()).toBe(0);
});

it("menghitung penggunaan per putaran, mempertahankan tautan dan memakai satu snapshot untuk semua tool", async () => {
  const before = chatMetrics();
  vi.mocked(getDataset).mockResolvedValue({ list } as Awaited<ReturnType<typeof getDataset>>);
  const calls = [0, 1].map(index => ({
    index, id: "tool-" + index, function: { name: "cari_formasi", arguments: '{"query":"informatika"}' },
  }));
  fetchAI.mockResolvedValueOnce(new Response(line({ choices: [{ delta: { tool_calls: calls } }] }) +
    line({ choices: [], usage: { total_tokens: 123 } }) + end))
    .mockResolvedValueOnce(new Response(answer + line({ usage: { prompt_tokens: 20, completion_tokens: 7 } }) + end));
  const body = await (await send()).text();
  expect(body).toContain("event: links");
  expect(body).toContain("event: done");
  expect(getDataset).toHaveBeenCalledOnce();
  expect(recordChatInsight).toHaveBeenCalledOnce();
  expect(JSON.parse(String(fetchAI.mock.calls[0][1]?.body)).stream_options.include_usage).toBe(true);
  expect(chatMetrics()).toMatchObject({ tokens: before.tokens + 150, reportedTurns: before.reportedTurns + 2, completed: before.completed + 1 });
});

it("memakai fallback Gemini dan memisahkan panggilan tanpa laporan token", async () => {
  vi.stubEnv("GEMINI_API_KEY", "uji");
  const before = chatMetrics();
  fetchAI.mockResolvedValueOnce(new Response("unsupported model", { status: 400 }))
    .mockResolvedValueOnce(new Response(answer + line({ usageMetadata: { totalTokenCount: 77 } }) + end));
  const result = await (await send()).text();
  expect(result).toContain("gemini-4-hydrogen");
  expect(chatMetrics()).toMatchObject({ turns: before.turns + 2, reportedTurns: before.reportedTurns + 1, tokens: before.tokens + 77 });
});

it("mencatat kegagalan provider tanpa mengirim isi error mentah", async () => {
  const before = chatMetrics();
  fetchAI.mockResolvedValue(new Response(line({ error: { message: "internal" } })));
  const body = await (await send()).text();
  expect(body).toContain("event: error");
  expect(body).not.toContain("internal");
  expect(chatMetrics().errors).toEqual(before.errors + 1);
  expect(recordChatInsight).not.toHaveBeenCalled();
});

it("membatasi cache menurut versi, jenjang, kapasitas dan waktu tanpa memotong total", () => {
  const rows = Array.from({ length: 20 }, (_, i) => ({ ...list[0], id: String(i), jumlah: i % 7 }));
  const first = searchFormasiList(rows, "Informatika", null);
  expect(first.top).toEqual([...rows].sort((a, b) => b.jumlah - a.jumlah).slice(0, 6));
  expect(first.count).toBe(20);
  expect(first.totalKuota).toBe(rows.reduce((n, r) => n + r.jumlah, 0));
  expect(searchFormasiList(rows, " informatika ", null)).toBe(first);
  expect(searchFormasiList(rows, "informatika", "S-1")).not.toBe(first);
  expect(searchFormasiList([...rows], "informatika", null)).not.toBe(first);
  vi.advanceTimersByTime(60_000);
  const updated = searchFormasiList(rows, "informatika", null);
  expect(updated).not.toBe(first);
  for (let i = 0; i < 128; i++) searchFormasiList(rows, "query " + i, null);
  expect(searchFormasiList(rows, "informatika", null)).not.toBe(updated);
});
