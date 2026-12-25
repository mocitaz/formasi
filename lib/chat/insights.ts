import { chatMetrics } from "./runtime";
import { promises as fs } from "node:fs";
import path from "node:path";
import { sql } from "drizzle-orm";
import { getDb, isDbConfigured } from "@/lib/db";

export type ChatTopic =
  | "Formasi & Jurusan"
  | "Syarat & Berkas"
  | "SKD, SKB & Passing Grade"
  | "Jadwal & Tahapan"
  | "Gaji & Tunjangan"
  | "Akun & Paket"
  | "Lainnya";

export type ChatLogRecord = {
  id: string;
  question: string;
  topic: ChatTopic;
  pathname: string;
  toolsUsed: string[];
  success: boolean;
  createdAt: string;
  flag?: ChatFlag | null;
};

export type ChatFlag = "BAD" | "FAQ" | "ARTICLE";

export type ChatInsightsSummary = {
  runtime: ReturnType<typeof chatMetrics>;
  days: number;
  totalQuestions: number;
  fallbackCount: number;
  toolHitRatePct: number;
  topics: { topic: ChatTopic; count: number; pct: number }[];
  topQuestions: { question: string; topic: ChatTopic; count: number; lastAskedAt: string }[];
  recentLogs: ChatLogRecord[];
};

const localFile = () => path.join(process.cwd(), ".data", "chat-logs.json");
const MAX_LOCAL = 3000;
let tableReady: Promise<void> | undefined;
let localQueue = Promise.resolve();

export function classifyChatTopic(text: string): ChatTopic {
  const q = text.toLowerCase();
  if (/(passing grade|pg\b|skd|skb|twk|tiu|tkp|tryout|cat\b|skor|nilai akhir|bobot)/i.test(q)) {
    return "SKD, SKB & Passing Grade";
  }
  if (/(jadwal|kapan|tanggal|tahapan|pendaftaran|pengumuman|ramadhan|sanggah|sscasn)/i.test(q)) {
    return "Jadwal & Tahapan";
  }
  if (/(gaji|tunjangan|tukin|penghasilan|take home)/i.test(q)) {
    return "Gaji & Tunjangan";
  }
  if (/(syarat|berkas|toefl|ipk|tinggi badan|str\b|akreditasi|usia|umur|swafoto|meterai|edaran|dokumen|kesamaptaan)/i.test(q)) {
    return "Syarat & Berkas";
  }
  if (/(formasi|jurusan|prodi|lulusan|s1|d3|sma|slta|instansi|kementerian|jabatan|kuota|peluang|saingan)/i.test(q)) {
    return "Formasi & Jurusan";
  }
  if (/(paket|harga|bayar|voucher|langganan|akun|login|daftar|premium)/i.test(q)) {
    return "Akun & Paket";
  }
  return "Lainnya";
}

function ensurePgTable() {
  return tableReady ??= createTable().catch(error => {
    tableReady = undefined;
    throw error;
  });
}

async function createTable() {
  const db = getDb();
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS app_chat_logs (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      question text NOT NULL,
      topic text NOT NULL DEFAULT 'Lainnya',
      pathname text NOT NULL DEFAULT '/',
      tools_used text NOT NULL DEFAULT '',
      success boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS app_chat_logs_created_idx ON app_chat_logs (created_at);`);
  await db.execute(sql`ALTER TABLE app_chat_logs ADD COLUMN IF NOT EXISTS flag text`);
}

async function appendLocal(record: ChatLogRecord) {
  const file = localFile();
  let list: ChatLogRecord[] = [];
  try {
    const parsed: unknown = JSON.parse(await fs.readFile(file, "utf8"));
    if (!Array.isArray(parsed)) throw new Error("Format riwayat Zoey tidak valid");
    list = parsed;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  list.unshift(record);
  if (list.length > MAX_LOCAL) list.length = MAX_LOCAL;
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = file + "." + crypto.randomUUID() + ".tmp";
  try {
    await fs.writeFile(tmp, JSON.stringify(list), { flag: "wx", mode: 0o600 });
    await fs.rename(tmp, file);
  } finally {
    await fs.unlink(tmp).catch(() => {});
  }
}

export async function recordChatInsight(input: {
  question: string;
  pathname?: string;
  toolsUsed: string[];
  success: boolean;
}): Promise<void> {
  const cleanQ = input.question.replace(/\s+/g, " ").trim().slice(0, 400);
  if (cleanQ.length < 3) return;
  const topic = classifyChatTopic(cleanQ);
  const cleanPath = (input.pathname || "/").split("?")[0].slice(0, 140) || "/";
  const toolsStr = input.toolsUsed.slice(0, 5).join(",");

  try {
    if (isDbConfigured()) {
      await ensurePgTable();
      const db = getDb();
      await db.execute(sql`
        INSERT INTO app_chat_logs (question, topic, pathname, tools_used, success)
        VALUES (${cleanQ}, ${topic}, ${cleanPath}, ${toolsStr}, ${input.success})
      `);
      return;
    }

    const record = {
      id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      question: cleanQ,
      topic,
      pathname: cleanPath,
      toolsUsed: input.toolsUsed.slice(0, 5),
      success: input.success,
      createdAt: new Date().toISOString(),
    };
    // Jangan sampai dua balasan bersamaan menimpa riwayat yang dibaca sebelumnya.
    localQueue = localQueue.then(() => appendLocal(record)).catch(() => {
      console.warn("[Zoey] Riwayat lokal gagal disimpan");
    });
    await localQueue;
  } catch {
    /* logging insight tidak boleh mengganggu chat user */
  }
}

export async function setChatFlag(id: string, flag: ChatFlag | null): Promise<boolean> {
  if (isDbConfigured()) {
    await ensurePgTable();
    const rows = await getDb().execute<{ id: string }>(sql`UPDATE app_chat_logs SET flag = ${flag} WHERE id::text = ${id} RETURNING id::text`);
    return rows.length > 0;
  }
  let found = false;
  localQueue = localQueue.then(async () => {
    const list = JSON.parse(await fs.readFile(localFile(), "utf8")) as ChatLogRecord[];
    const target = list.find((l) => l.id === id);
    if (!target) return;
    target.flag = flag;
    found = true;
    await fs.writeFile(localFile(), JSON.stringify(list), { mode: 0o600 });
  }).catch(() => {});
  await localQueue;
  return found;
}

export async function getChatInsightsSummary(rawDays = 14): Promise<ChatInsightsSummary> {
  const days = Math.max(7, Math.min(30, Math.round(rawDays)));
  const rangeStartIso = new Date(Date.now() - days * 86_400_000).toISOString();
  let logs: ChatLogRecord[] = [];

  if (isDbConfigured()) {
    try {
      await ensurePgTable();
      const db = getDb();
      const rows = await db.execute<{
        id: string;
        question: string;
        topic: string;
        pathname: string;
        tools_used: string;
        success: boolean;
        created_at: string;
        flag: string | null;
      }>(sql`
        SELECT id::text, question, topic, pathname, tools_used, success, created_at::text, flag
        FROM app_chat_logs
        WHERE created_at >= ${rangeStartIso}::timestamptz
        ORDER BY created_at DESC
        LIMIT 500
      `);
      logs = rows.map((r) => ({
        id: r.id,
        question: r.question,
        topic: (r.topic as ChatTopic) || "Lainnya",
        pathname: r.pathname || "/",
        toolsUsed: r.tools_used ? r.tools_used.split(",").filter(Boolean) : [],
        success: Boolean(r.success),
        createdAt: r.created_at,
        flag: r.flag as ChatFlag | null,
      }));
    } catch {
      logs = [];
    }
  } else {
    try {
      const raw = await fs.readFile(localFile(), "utf8");
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        const minMs = Date.now() - days * 86_400_000;
        logs = (parsed as ChatLogRecord[]).filter((l) => new Date(l.createdAt).getTime() >= minMs).slice(0, 500);
      }
    } catch {
      logs = [];
    }
  }

  const totalQuestions = logs.length;
  const fallbackCount = logs.filter((l) => !l.success).length;
  const toolHits = logs.filter((l) => l.toolsUsed.length > 0).length;
  const toolHitRatePct = totalQuestions > 0 ? Math.round((toolHits / totalQuestions) * 100) : 0;

  const topicMap = new Map<ChatTopic, number>();
  const qMap = new Map<string, { question: string; topic: ChatTopic; count: number; lastAskedAt: string }>();

  for (const l of logs) {
    topicMap.set(l.topic, (topicMap.get(l.topic) ?? 0) + 1);
    const normKey = l.question.toLowerCase().replace(/[?!.,]+$/g, "").trim();
    const cur = qMap.get(normKey);
    if (!cur) {
      qMap.set(normKey, { question: l.question, topic: l.topic, count: 1, lastAskedAt: l.createdAt });
    } else {
      cur.count += 1;
      if (l.createdAt > cur.lastAskedAt) cur.lastAskedAt = l.createdAt;
    }
  }

  const topics = [...topicMap.entries()]
    .map(([topic, count]) => ({
      topic,
      count,
      pct: totalQuestions > 0 ? Math.round((count / totalQuestions) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  const topQuestions = [...qMap.values()]
    .sort((a, b) => b.count - a.count || (b.lastAskedAt > a.lastAskedAt ? 1 : -1))
    .slice(0, 20);

  return {
    runtime: chatMetrics(),
    days,
    totalQuestions,
    fallbackCount,
    toolHitRatePct,
    topics,
    topQuestions,
    recentLogs: logs.slice(0, 50),
  };
}
