import { promises as fs } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { getChatInsightsSummary, recordChatInsight } from "@/lib/chat/insights";

let root: string;
let file: string;
beforeEach(async () => {
  root = await fs.mkdtemp(path.join(tmpdir(), "zoey-history-"));
  vi.stubEnv("DATABASE_URL", "");
  vi.spyOn(process, "cwd").mockReturnValue(root);
  await fs.mkdir(path.join(root, ".data"));
  file = path.join(root, ".data", "chat-logs.json");
});
afterEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  await fs.rm(root, { recursive: true, force: true });
});
const save = (n: number) => recordChatInsight({ question: "Formasi " + n, toolsUsed: ["cari_formasi"], success: true });

it("mempertahankan data lama saat beberapa jawaban selesai bersamaan", async () => {
  const old = { id: "lama", question: "Jadwal?", pathname: "/", toolsUsed: [], success: true, topic: "Lainnya", createdAt: new Date().toISOString() };
  await fs.writeFile(file, JSON.stringify([old]));
  await Promise.all(Array.from({ length: 8 }, (_, i) => save(i)));
  const data = await getChatInsightsSummary();
  expect(data.totalQuestions).toBe(9);
  expect(data.recentLogs.at(-1)).toEqual(old);
  expect(data.runtime.active).toBe(0);
  expect(await fs.readdir(path.dirname(file))).toEqual(["chat-logs.json"]);
});

it("tidak menimpa riwayat yang belum dapat dibaca, antrean pulih setelah berkas diperbaiki", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  await fs.writeFile(file, "[{");
  await save(1);
  expect(await fs.readFile(file, "utf8")).toBe("[{");
  await fs.writeFile(file, "[]");
  await save(2);
  expect((await getChatInsightsSummary()).totalQuestions).toBe(1);
});

const pg = process.env.TEST_DATABASE_URL;
it.skipIf(!pg)("membaca log PostgreSQL yang sudah ada bersama log baru tanpa mengubah riwayat", async () => {
  vi.stubEnv("DATABASE_URL", pg);
  const { getDb } = await import("@/lib/db");
  const { sql } = await import("drizzle-orm");
  const db = getDb();
  const tag = crypto.randomUUID();
  const write = (i: number) => recordChatInsight({
    question: tag + i, pathname: "/cari?q=contoh", success: true, toolsUsed: ["cari_formasi"],
  });
  await write(0);
  const [old] = await db.execute(sql`select * from app_chat_logs where question = ${tag + 0}`);
  expect(old.pathname).toBe("/cari");
  await Promise.all([1, 2, 3, 4].map(write));
  const summary = await getChatInsightsSummary();
  expect(summary.recentLogs.filter(l => l.question.startsWith(tag))).toHaveLength(5);
  const [again] = await db.execute(sql`select * from app_chat_logs where question = ${tag + 0}`);
  expect(again).toEqual(old);
});
