/**
 * Lightweight TTL cache & rate-limit helper untuk Tryout Akbar & Auth.
 * - Menggunakan in-memory TTL map secara default (zero dependency).
 * - Siap disambungkan ke Redis HTTP/REST (mis. Upstash/VPS Redis proxy) saat REDIS_REST_URL diisi.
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
    m.set(key, { value: 1, expiresAt: now + windowSeconds * 1000 });
    return { allowed: true, remaining: limit - 1 };
  }
  if (cur.value >= limit) return { allowed: false, remaining: 0 };
  cur.value += 1;
  return { allowed: true, remaining: limit - cur.value };
}
