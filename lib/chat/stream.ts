import type { OpenAIToolCall } from "@/lib/chat/provider";
import type { ChatSession } from "@/lib/chat/runtime";

type StreamTurnResult = {
  toolCalls: OpenAIToolCall[];
  emittedAnyText: boolean;
};

export const TOOL_STATUS_LABELS: Record<string, string> = {
  cari_formasi: "Mencari formasi di database BKN…",
  cek_syarat_formasi: "Memeriksa kecocokan syarat formasi…",
  bandingkan_formasi: "Membandingkan data 2 formasi…",
  surat_edaran_instansi: "Membaca surat edaran resmi instansi…",
  jadwal_cpns: "Mengambil jadwal resmi 27 tahapan BKN…",
  rekomendasi_fitur_belajar: "Menyiapkan rekomendasi fitur Portal CPNS…",
};

function stripEmojis(text: string): string {
  return text.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, "");
}

export async function pipeOpenAIStream(
  res: Response,
  session: ChatSession,
): Promise<StreamTurnResult> {
  const { signal, emit } = session;
  const reader = res.body?.getReader();
  if (!reader) return { toolCalls: [], emittedAnyText: false };

  const decoder = new TextDecoder();
  let buffer = "";
  let emittedAnyText = false;
  const tcMap = new Map<
    number,
    { id: string; name: string; arguments: string; extra_content?: Record<string, unknown> }
  >();

  let tokens: number | null = null;
  let received = 0;
  const cancel = () => { void reader.cancel().catch(() => {}); };
  signal.addEventListener("abort", cancel, { once: true });
  try {
    stream: while (true) {
      const { done, value } = await reader.read();
      signal.throwIfAborted();
      if (done && !buffer) break;
      if (!done) {
        received += value.byteLength;
        if (received > 2_097_152) throw new Error("Provider stream too large");
        session.streaming();
      }
      buffer += done ? decoder.decode() + "\n" : decoder.decode(value, { stream: true });

      let idx: number;
      while ((idx = buffer.indexOf("\n")) !== -1) {
        const line = buffer.slice(0, idx).trim();
        buffer = buffer.slice(idx + 1);
        if (!line.startsWith("data:")) continue;
        const raw = line.slice(5).trim();
        if (raw === "[DONE]") break stream;
        if (!raw) continue;

        const chunk = JSON.parse(raw) as {
          error?: unknown;
          usage?: { total_tokens?: number; prompt_tokens?: number; completion_tokens?: number };
          usageMetadata?: { totalTokenCount?: number };
          choices?: {
            delta?: {
              content?: string | null;
              tool_calls?: {
                index?: number;
                id?: string;
                function?: { name?: string; arguments?: string };
                extra_content?: Record<string, unknown>;
              }[];
            };
          }[];
        };
        if (chunk.error) throw new Error("Provider stream error");
        const u = chunk.usage;
        const reported = u?.total_tokens ?? chunk.usageMetadata?.totalTokenCount ??
          (u?.prompt_tokens != null && u.completion_tokens != null ? u.prompt_tokens + u.completion_tokens : null);
        if (reported !== null) tokens = reported;
        const delta = chunk.choices?.[0]?.delta;
        if (!delta) continue;

        if (delta.content) {
          const cleanText = stripEmojis(delta.content);
          if (cleanText) {
            emittedAnyText = true;
            emit("delta", { text: cleanText });
          }
        }

        if (delta.tool_calls) {
          for (const tc of delta.tool_calls) {
            const i = tc.index ?? 0;
            const prev = tcMap.get(i) ?? { id: "", name: "", arguments: "" };
            if (tc.id) prev.id = tc.id;
            if (tc.function?.name) prev.name += tc.function.name;
            if (tc.function?.arguments) prev.arguments += tc.function.arguments;
            if (tc.extra_content) prev.extra_content = tc.extra_content;
            tcMap.set(i, prev);
          }
        }
      }
    }
  } finally {
    signal.removeEventListener("abort", cancel);
    session.usage(tokens);
    cancel();
    reader.releaseLock();
  }

  const toolCalls: OpenAIToolCall[] = [...tcMap.entries()]
    .sort((a, b) => a[0] - b[0])
    .filter(([, tc]) => tc.id && tc.name)
    .map(([, tc]) => ({
      id: tc.id,
      type: "function",
      function: { name: tc.name, arguments: tc.arguments },
      ...(tc.extra_content ? { extra_content: tc.extra_content } : {}),
    }));

  return { toolCalls, emittedAnyText };
}
