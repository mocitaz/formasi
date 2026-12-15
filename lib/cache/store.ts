import net from "node:net";

/**
 * Lightweight TTL cache & rate-limit helper untuk Tryout Akbar & Auth.
 * - Menggunakan Redis lokal (`REDIS_URL`, mis. redis://127.0.0.1:6379) secara atomik (INCR + EXPIRE) bila tersedia.
 * - Otomatis fallback ke in-memory TTL map tanpa error bila Redis tidak aktif.
 */

type CacheEntry<T> = { value: T; expiresAt: number };

const globalForCache = globalThis as unknown as {
  __formasiCache?: Map<string, CacheEntry<unknown>>;
};

function getMap() {
  if (!globalForCache.__formasiCache) globalForCache.__formasiCache = new Map();
  return globalForCache.__formasiCache;
}

export function cacheGet<T>(key: string): T | null {
  const m = getMap();
  const entry = m.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    m.delete(key);
    return null;
  }
  return entry.value as T;
}

export function cacheSet<T>(key: string, value: T, ttlSeconds = 60): void {
  const m = getMap();
  m.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
}

export function checkRateLimit(key: string, limit: number, windowSeconds: number): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const m = getMap();
  const cur = m.get(key) as CacheEntry<number> | undefined;
  if (!cur || now > cur.expiresAt) {
    if (m.size > 5000) for (const [k, v] of m) if (now > v.expiresAt) m.delete(k);
    m.set(key, { value: 1, expiresAt: now + windowSeconds * 1000 });
    return { allowed: true, remaining: limit - 1 };
  }
  if (cur.value >= limit) return { allowed: false, remaining: 0 };
  cur.value += 1;
  return { allowed: true, remaining: limit - cur.value };
}

function encodeResp(args: string[]): string {
  let out = `*${args.length}\r\n`;
  for (const a of args) {
    const bytes = Buffer.byteLength(a, "utf8");
    out += `$${bytes}\r\n${a}\r\n`;
  }
  return out;
}

function redisIncrWithTtl(redisUrl: string, key: string, windowSeconds: number): Promise<number> {
  return new Promise((resolve, reject) => {
    let parsed: URL;
    try {
      parsed = new URL(redisUrl);
    } catch {
      reject(new Error("Invalid REDIS_URL"));
      return;
    }

    const host = parsed.hostname || "127.0.0.1";
    const port = Number(parsed.port || "6379");
    const password = parsed.password ? decodeURIComponent(parsed.password) : "";

    const socket = net.createConnection({ host, port });
    socket.setTimeout(600);

    let buffer = "";
    let step = password ? 0 : 1; // 0 = AUTH, 1 = INCR, 2 = EXPIRE
    let countVal = 0;

    const fail = (err: Error) => {
      socket.destroy();
      reject(err);
    };

    socket.on("timeout", () => fail(new Error("Redis timeout")));
    socket.on("error", fail);

    socket.on("connect", () => {
      if (password) {
        socket.write(encodeResp(["AUTH", password]));
      } else {
        socket.write(encodeResp(["INCR", key]));
      }
    });

    socket.on("data", (chunk) => {
      buffer += chunk.toString("utf8");
      while (buffer.includes("\r\n")) {
        const idx = buffer.indexOf("\r\n");
        const line = buffer.slice(0, idx);
        buffer = buffer.slice(idx + 2);

        if (line.startsWith("-")) {
          fail(new Error(line.slice(1)));
          return;
        }
        if (step === 0) {
          step = 1;
          socket.write(encodeResp(["INCR", key]));
        } else if (step === 1) {
          countVal = Number(line.slice(1));
          if (countVal === 1) {
            step = 2;
            socket.write(encodeResp(["EXPIRE", key, String(windowSeconds)]));
          } else {
            socket.end();
            resolve(countVal);
            return;
          }
        } else if (step === 2) {
          socket.end();
          resolve(countVal);
          return;
        }
      }
    });
  });
}

/**
 * Rate limiter berbasis Redis (tahan restart PM2) dengan fallback otomatis ke in-memory Map.
 */
export async function checkRateLimitAsync(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<{ allowed: boolean; remaining: number }> {
  const redisUrl = process.env.REDIS_URL?.trim() || (process.env.NODE_ENV === "production" ? "redis://127.0.0.1:6379" : "");
  if (redisUrl) {
    try {
      const count = await redisIncrWithTtl(redisUrl, `portalcpns:rl:${key}`, windowSeconds);
      if (count > limit) return { allowed: false, remaining: 0 };
      return { allowed: true, remaining: Math.max(0, limit - count) };
    } catch {
      // Fallback mulus ke in-memory bila Redis sedang tidak dapat dijangkau
    }
  }
  return checkRateLimit(key, limit, windowSeconds);
}

/**
 * IP klien untuk rate limit. `x-real-ip` diisi nginx dan elemen terakhir `x-forwarded-for` ditambahkan proxy
 * terdekat; elemen pertama bisa dipalsukan pengirim sehingga tidak dipakai.
 */
export function clientIp(req: Request): string {
  const cf = req.headers.get("cf-connecting-ip")?.trim();
  if (cf) return cf;
  const real = req.headers.get("x-real-ip")?.trim();
  if (real) return real;
  return req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "unknown";
}
