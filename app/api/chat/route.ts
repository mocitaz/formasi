import { z } from "zod";
import { clientIp, checkRateLimitAsync } from "@/lib/cache/store";
import { NextResponse } from "next/server";
import { chatResponse } from "@/lib/chat/runtime";
import { getDataset } from "@/lib/data";
import { buildDynamicContext, BASE_SYSTEM_PROMPT, buildFollowups } from "@/lib/chat/prompt";
import { type OpenAIMessage, aiStreamFetch } from "@/lib/chat/provider";
import { type ChatLinkCard, runTool } from "@/lib/chat/tools";
import { pipeOpenAIStream, TOOL_STATUS_LABELS } from "@/lib/chat/stream";
import { recordChatInsight } from "@/lib/chat/insights";

export type { ChatLinkCard } from "@/lib/chat/tools";

export const runtime = "nodejs";

const RequestSchema = z.object({
  pathname: z.string().max(300).optional(),
  messages: z
    .array(
      z.discriminatedUnion("role", [
        z.object({ role: z.literal("user"), content: z.string().trim().min(1).max(800) }),
        z.object({ role: z.literal("assistant"), content: z.string().trim().min(1).max(6000) }),
      ]),
    )
    .min(1)
    .max(16),
});

// Rate limit terpusat (Redis / bounded memory): maks 25 pesan per 10 menit per IP
const RATE_WINDOW_SEC = 10 * 60;
const RATE_MAX = 25;

export async function POST(req: Request) {
  const ip = clientIp(req);
  const limit = await checkRateLimitAsync(`chat:zoey:${ip}`, RATE_MAX, RATE_WINDOW_SEC);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Permintaan pesan terlalu cepat. Mohon tunggu beberapa menit sebelum mengirim pesan kembali." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Format permintaan tidak valid." }, { status: 400 });
  }

  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Pesan tidak valid atau terlalu panjang (maks. 800 karakter)." },
      { status: 400 },
    );
  }

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const useGemini = Boolean(geminiKey);
  const apiKey = geminiKey || openaiKey;
  if (!apiKey) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY atau OPENAI_API_KEY belum dipasang di .env.local." },
      { status: 503 },
    );
  }

  const endpoint = useGemini
    ? "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"
    : "https://api.openai.com/v1/chat/completions";
  const primaryModel = useGemini
    ? process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite"
    : process.env.OPENAI_MODEL?.trim() || "gpt-6-luna";
  const fallbackModel = useGemini ? "gemini-4-hydrogen" : "gpt-4o-mini";

  return chatResponse(req.signal, async (session) => {
    const { emit, signal } = session;
    // Satu versi BKN per percakapan ini. Jangan muat snapshot untuk pertanyaan umum.
    let loaded: ReturnType<typeof getDataset> | undefined;
    const dataset = async () => {
      signal.throwIfAborted();
      const data = await (loaded ??= getDataset());
      signal.throwIfAborted();
      return data;
    };
    const { contextNote, activeFormasiId } = await buildDynamicContext(parsed.data.pathname, dataset);
    signal.throwIfAborted();
    const recentMessages = parsed.data.messages.slice(-6);
    const messages: OpenAIMessage[] = [
      { role: "system", content: BASE_SYSTEM_PROMPT + contextNote },
      ...recentMessages.map((m) => ({ role: m.role, content: m.content })),
    ];
    const collectedLinks: ChatLinkCard[] = [];
    const toolsCalled = new Set<string>();
    let activeModel = primaryModel;
    const lastUserText = recentMessages[recentMessages.length - 1]?.content ?? "";

    for (let step = 0; step < 3; step++) {
      const request = () => aiStreamFetch(session, endpoint, apiKey, activeModel, messages, step < 2, useGemini);
      let res = await request();
      if (!res.ok && activeModel !== fallbackModel && [400, 404, 429].includes(res.status)) {
        const detail = await res.text();
        signal.throwIfAborted();
        if (res.status === 429 || /model|not found|does not exist|unsupported|reasoning_effort/i.test(detail)) {
          activeModel = fallbackModel;
          res = await request();
        }
      }
      if (!res.ok) {
        void res.body?.cancel().catch(() => {});
        emit("error", { message: res.status === 429
          ? "Kuota AI sedang padat sementara. Silakan coba kirim ulang beberapa detik lagi."
          : "Layanan Zoey sedang mengalami gangguan sementara. Silakan coba lagi." });
        return false;
      }

      const { toolCalls, emittedAnyText } = await pipeOpenAIStream(res, session);
      signal.throwIfAborted();
      if (toolCalls.length > 0 && step < 2) {
        const calls = toolCalls.slice(0, 3);
        messages.push({ role: "assistant", content: null, tool_calls: calls });
        for (const tc of calls) {
          signal.throwIfAborted();
          toolsCalled.add(tc.function.name);
          const statusLabel = TOOL_STATUS_LABELS[tc.function.name];
          if (statusLabel) emit("status", { text: statusLabel });
          const result = await runTool(tc.function.name, tc.function.arguments, collectedLinks, activeFormasiId, dataset);
          messages.push({ role: "tool", tool_call_id: tc.id, content: result });
        }
        continue;
      }

      if (!emittedAnyText) {
        emit("delta", { text: "Maaf, Zoey sedang mengalami kendala sebentar. Silakan kirim ulang pertanyaanmu terkait formasi atau syarat CPNS 2026." });
      }
      if (collectedLinks.length > 0) emit("links", { links: collectedLinks.slice(0, 4) });
      emit("followups", { items: buildFollowups({ toolsCalled, pathname: parsed.data.pathname, lastUserText }) });
      emit("done", { model: activeModel });
      void recordChatInsight({
        question: lastUserText,
        pathname: parsed.data.pathname,
        toolsUsed: [...toolsCalled],
        success: emittedAnyText,
      });
      return emittedAnyText;
    }
    return false;
  });
}
