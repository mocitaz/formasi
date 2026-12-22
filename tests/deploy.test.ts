import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";

const script = readFileSync("scripts/deploy-build.sh", "utf8");
const old = "1".repeat(40);
const target = "2".repeat(40);
let root: string;
function write(file: string, value: string) {
  const dest = path.join(root, file);
  mkdirSync(path.dirname(dest), { recursive: true });
  writeFileSync(dest, value, { mode: 0o700 });
}
function read(file: string) { return readFileSync(path.join(root, file), "utf8").trim(); }
function stub(name: string, body: string) {
  write(".local/bin/" + name, "#!/bin/bash\nset -eu\n" + body);
}

beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), "formasi-release-"));
  write(".git/revision", old);
  write(".next/BUILD_ID", "legacy");
  write(".next/static/old.js", "old asset");
  write("node_modules/revision", old);
  write(".data/participant", "riwayat asli");
  write("origin", target);
  write("events", "");
  write("candidate/package.json", "{}");
  // Seluruh perintah yang mengubah source, paket, atau proses diganti di sandbox sementara.
  stub("git", `
case "$1" in
  rev-parse) if [[ "$2" == HEAD ]]; then cat .git/revision; else cat origin; fi ;;
  branch) echo main ;;
  status) if [[ "$SCENARIO" == dirty ]]; then echo " M app"; fi ;;
  merge-base|fetch) : ;;
  archive) test "$2" = "$TARGET"; tar -cf - -C candidate . ;;
  checkout) if [[ "$3" == main ]]; then echo "$OLD_ID" >.git/revision; else echo "$4" >.git/revision; fi ;;
  *) exit 91 ;;
esac`);
  stub("pm2", `
echo "$1 $(cat .next/BUILD_ID)" >>events
if [[ "$SCENARIO" == start && "$1" == start && "$(cat .next/BUILD_ID)" != legacy ]]; then exit 2; fi`);
  stub("node", `
case "$1" in
  -e) if [[ "$SCENARIO" == schema ]]; then exit 1; fi ;;
  -p) echo unique ;;
  scripts/deploy-smoke.mjs)
    test "$3" = "$TARGET"
    test "$4" = "$(cat .next/BUILD_ID)"
    if [[ "$SCENARIO" == smoke ]]; then exit 1; fi ;;
  *) exit 92 ;;
esac`);
  // Batas 10 menit dipercepat hanya untuk skenario macet, tetap memakai timeout asli milik sistem.
  stub("timeout", `
if [[ "$1" == -k ]]; then
  shift 3
  if [[ "$SCENARIO" == hang ]]; then exec /usr/bin/timeout -k 1 1 "$@"; fi
  exec "$@"
fi
shift; exec "$@"`);
  stub("flock", '[[ "$SCENARIO" != busy ]]');
  stub("curl", 'test "$(cat .next/BUILD_ID)" = legacy');
  stub("pnpm", `
case "$1" in
  install) mkdir node_modules; echo "$TARGET" >node_modules/revision ;;
  build)
    test "$(cat .data/participant)" = "riwayat asli"
    if [[ "$SCENARIO" == build ]]; then exit 1; fi
    if [[ "$SCENARIO" == hang ]]; then
      echo $$ > "$HOME/build.pid"
      trap "" TERM
      while true; do sleep 0.2; done
    fi
    if [[ "$SCENARIO" == advanced ]]; then echo newer > "$HOME/origin"; fi
    mkdir .next
    echo "$FORMASI_RELEASE_ID" >.next/BUILD_ID ;;
  *) exit 93 ;;
esac`);
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

function deploy(scenario: string, sha = target) {
  // Kirim lewat stdin seperti runner SSH. Tidak memakai repo, PM2 atau kredensial pengguna.
  return spawnSync("bash", ["-s", "--", sha], {
    cwd: root, input: script, encoding: "utf8", timeout: 10000,
    env: { NODE_ENV: "test", PATH: "/usr/bin:/bin", HOME: root, OLD_ID: old, TARGET: target, SCENARIO: scenario, MIN_BUILD_MB: "999999999" },
  });
}

it("mengaktifkan SHA yang diuji, membawa aset lama dan mempertahankan data", () => {
  const res = deploy("ok");
  expect(res.status, res.stderr).toBe(0);
  expect(read(".git/revision")).toBe(target);
  expect(read(".next/BUILD_ID")).toBe(target + "-unique");
  expect(read("node_modules/revision")).toBe(target);
  expect(read(".next/static/old.js")).toBe("old asset");
  expect(read(".data/participant")).toBe("riwayat asli");
}, 12000);

it.each(["busy", "dirty", "schema", "invalid", "advanced", "build", "start", "smoke"])(
  "menjaga rilis lama ketika tahap %s gagal", scenario => {
    const res = deploy(scenario, scenario === "invalid" ? "main" : target);
    expect(res.error).toBeUndefined();
    expect(res.status).not.toBe(0);
    expect(read(".git/revision")).toBe(old);
    expect(read("node_modules/revision")).toBe(old);
    expect(read(".next/BUILD_ID")).toBe("legacy");
    expect(read(".data/participant")).toBe("riwayat asli");
    if (["busy", "dirty", "schema", "invalid"].includes(scenario)) expect(read("events")).toBe("");
    else expect(read("events")).toMatch(/start legacy$/);
    if (scenario === "smoke") expect(read("events")).toContain("start " + target);
  },
);

it("menghentikan build yang macet, termasuk yang mengabaikan TERM, lalu menyalakan rilis lama", () => {
  expect(script).toContain("timeout -k 30 600 pnpm build");
  const res = deploy("hang");
  expect(res.error).toBeUndefined();
  expect(res.status).not.toBe(0);
  expect(res.stderr).toContain("Versi sebelumnya dipertahankan");
  expect(read(".git/revision")).toBe(old);
  expect(read("node_modules/revision")).toBe(old);
  expect(read(".next/BUILD_ID")).toBe("legacy");
  expect(read(".data/participant")).toBe("riwayat asli");
  expect(read("events")).toBe("stop legacy\nstart legacy");
  expect(() => process.kill(Number(read("build.pid")), 0)).toThrow();
}, 12000);

const smokeModule = "../scripts/deploy-smoke.mjs";
it.each(["stale", "empty", "login", "checkout", "restart", "ok"])(
  "pemeriksaan HTTP memvalidasi proses, data dan alur publik (%s)", async scenario => {
    const { smoke } = await import(smokeModule);
    let probes = 0;
    const requests: string[] = [];
    const build = target + "-unique";
    const http = async (url: URL, options: RequestInit) => {
      const route = url.pathname;
      requests.push(route);
      if (route === "/api/version") {
        probes++;
        const stale = scenario === "stale" || (scenario === "restart" && probes > 1);
        return Response.json({ sha: target, buildId: stale ? target + "-other" : build });
      }
      if (route === "/api/formasi") return Response.json({ total: 1, data: scenario === "empty" ? [] : [{ id: "1" }] });
      if (route.startsWith("/api/")) {
        expect(options.method).toBe("POST");
        expect(options.body).toBe("{}");
        expect(options.credentials).toBeUndefined();
        return Response.json({ error: "Masuk dahulu" }, { status: scenario === "checkout" && route === "/api/checkout" ? 200 : 401 });
      }
      const title = scenario === "login" && route === "/masuk" ? "Server Error" : "CPNS Cari Formasi Masuk Akun Tryout CAT Paket Tryout";
      return new Response(`<title>${title}</title>`, { headers: { "Content-Type": "text/html" } });
    };
    const result = smoke("http://127.0.0.1:3000/api/formasi?limit=1", target, build, http, async () => {});
    if (scenario === "ok") {
      await result;
      expect(requests).toEqual(["/api/version", "/api/formasi", "/", "/cari", "/masuk", "/tryout", "/paket", "/api/tryout/start", "/api/checkout", "/api/version"]);
    } else {
      await expect(result).rejects.toThrow();
      if (scenario === "stale") expect(new Set(requests).size).toBe(1);
    }
  },
);
