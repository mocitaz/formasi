// Satu proses PM2 pada VPS. Hanya penghitung agregat, tanpa teks, token akses atau identitas peserta.
const host = globalThis as typeof globalThis & { __zoeyStats?: typeof initial };
const initial = {
  active: 0, rejected: 0, cancelled: 0, completed: 0, errors: 0, timeouts: 0,
  durationMs: 0, tokens: 0, reportedTurns: 0, turns: 0,
};
const stats = host.__zoeyStats ??= initial;

function capacity() {
  const n = Number(process.env.ZOEY_MAX_STREAMS);
  return Number.isInteger(n) && n >= 1 && n <= 32 ? n : 4;
}

export function chatMetrics() {
  const { durationMs, ...counters } = stats;
  const ended = stats.completed + stats.errors;
  return {
    ...counters, capacity: capacity(),
    avgMs: ended ? Math.round(durationMs / ended) : null,
    errorPct: ended ? Math.round(stats.errors * 1000 / ended) / 10 : null,
  };
}

type Outcome = "completed" | "error" | "timeout" | "cancelled";
export type ChatSession = {
  signal: AbortSignal;
  emit: (event: string, data: unknown) => void;
  connecting: () => void;
  streaming: () => void;
  usage: (total: number | null) => void;
};

export function chatResponse(client: AbortSignal, run: (session: ChatSession) => Promise<boolean>): Response {
  if (client.aborted) return new Response(null, { status: 499 });
  if (stats.active >= capacity()) {
    stats.rejected++;
    return Response.json({ error: "Zoey sedang melayani banyak peserta. Coba lagi dalam beberapa detik." },
      { status: 503, headers: { "Retry-After": "5", "Cache-Control": "no-store" } });
  }
  stats.active++;
  const started = Date.now();
  const upstream = new AbortController();
  const encoder = new TextEncoder();
  let closed = false;
  let idle: ReturnType<typeof setTimeout> | undefined;
  let controller: ReadableStreamDefaultController<Uint8Array>;
  const deadline = setTimeout(() => finish("timeout"), 60_000);
  const disconnect = () => finish("cancelled");

  function emit(event: string, data: unknown) {
    if (!closed) controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
  }

  // Semua jalur keluar, termasuk cancel dari reader, hanya melepas satu slot.
  function finish(outcome: Outcome, readerCancelled = false) {
    if (closed) return;
    if (outcome === "timeout") emit("error", { message: "Zoey terlalu lama merespons. Silakan coba lagi." });
    closed = true;
    clearTimeout(deadline);
    clearTimeout(idle);
    client.removeEventListener("abort", disconnect);
    stats.active--;
    if (outcome === "cancelled") stats.cancelled++;
    else {
      stats.durationMs += Date.now() - started;
      if (outcome === "completed") stats.completed++;
      else stats.errors++;
      if (outcome === "timeout") stats.timeouts++;
    }
    upstream.abort();
    if (!readerCancelled) controller.close();
  }

  function watch(ms: number) {
    upstream.signal.throwIfAborted();
    clearTimeout(idle);
    idle = setTimeout(() => finish("timeout"), ms);
  }

  const session: ChatSession = {
    signal: upstream.signal,
    emit,
    connecting() { watch(10_000); stats.turns++; },
    streaming() { watch(15_000); },
    usage(total) {
      if (total !== null && Number.isSafeInteger(total) && total >= 0) {
        stats.reportedTurns++;
        stats.tokens += total;
      }
    },
  };
  const stream = new ReadableStream<Uint8Array>({
    start(target) {
      controller = target;
      client.addEventListener("abort", disconnect, { once: true });
      void run(session).then(ok => finish(ok ? "completed" : "error"), () => {
        if (closed) return;
        emit("error", { message: "Koneksi ke layanan Zoey terputus. Silakan coba lagi." });
        finish("error");
      });
    },
    cancel() { finish("cancelled", true); },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
