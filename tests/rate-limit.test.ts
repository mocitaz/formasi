import net from "node:net";
import { afterEach, expect, it, vi } from "vitest";
import { checkRateLimitAsync } from "@/lib/cache/store";

let server: net.Server | undefined;
afterEach(async () => {
  vi.unstubAllEnvs();
  await new Promise<void>((r) => (server ? server.close(() => r()) : r()));
  server = undefined;
});

/** Server RESP tiruan. `reply` menerima argumen perintah, seperti yang diterima Redis. */
async function redis(reply: (args: string[], socket: net.Socket) => string | null, password = "") {
  const seen: string[][] = [];
  server = net.createServer((socket) => {
    socket.on("error", () => {});
    socket.on("data", (d) => {
      const args = d.toString().split("\r\n").reduce<string[]>((out, _l, i, all) => (i > 0 && all[i - 1].startsWith("$") ? [...out, all.slice(i).join("\r\n")] : out), []);
      const clean = args.map((a) => a.split("\r\n")[0]);
      seen.push([d.toString(), ...clean]);
      const out = reply(clean, socket);
      if (out) socket.write(out);
    });
  });
  await new Promise<void>((r) => server!.listen(0, "127.0.0.1", r));
  const { port } = server.address() as net.AddressInfo;
  vi.stubEnv("REDIS_URL", `redis://${password ? `:${password}@` : ""}127.0.0.1:${port}`);
  return seen;
}

it("menaikkan penghitung dan memasang TTL dalam satu perintah", async () => {
  let n = 0;
  const seen = await redis(() => `:${++n}\r\n`);
  const allowed = [];
  for (let i = 0; i < 3; i++) allowed.push((await checkRateLimitAsync("satu", 2, 60)).allowed);
  expect(allowed).toEqual([true, true, false]);
  expect(seen).toHaveLength(3);
  for (const [raw, command] of seen) {
    expect(command).toBe("EVAL");
    expect(raw).toContain("INCR");
    expect(raw).toContain("EXPIRE");
    expect(raw).toContain("portalcpns:rl:satu");
  }
});

it("masuk dengan kata sandi sebelum menghitung", async () => {
  const seen = await redis((args) => (args[0] === "AUTH" ? "+OK\r\n" : ":1\r\n"), "rahasia");
  expect((await checkRateLimitAsync("sandi", 5, 60)).remaining).toBe(4);
  expect(seen.map((s) => s[1])).toEqual(["AUTH", "EVAL"]);
});

it.each([
  ["ditutup normal", (s: net.Socket) => void s.end()],
  ["diputus paksa", (s: net.Socket) => void s.resetAndDestroy()],
  ["tidak menjawab", () => {}],
])("beralih ke memori dan tidak menggantung saat koneksi %s", async (name, act) => {
  await redis((_a, socket) => (act(socket), null));
  const started = Date.now();
  const allowed = [];
  for (let i = 0; i < 2; i++) allowed.push((await checkRateLimitAsync(`putus-${name}`, 1, 60)).allowed);
  expect(allowed).toEqual([true, false]);
  expect(Date.now() - started).toBeLessThan(3000);
});
