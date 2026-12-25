import { NextResponse } from "next/server";
import { staffRoute } from "@/lib/auth/admin-api";
import { parseActivityFilter, queryActivity } from "@/lib/activity";
import { getDataset } from "@/lib/data";
import { prettyJabatan } from "@/lib/normalize";
import { readBankStore } from "@/lib/tryout/bank";

export const dynamic = "force-dynamic";

const PAGES: Record<string, string> = {
  "/": "Beranda", "/tryout": "Katalog tryout", "/paket": "Harga paket", "/cari": "Cari formasi", "/masuk": "Halaman masuk",
  "/daftar": "Halaman daftar", "/dashboard": "Dashboard peserta", "/informasi": "Informasi CPNS", "/statistik": "Statistik", "/instansi": "Daftar instansi",
};

export const GET = staffRoute("ADMIN", async ({ req }) => {
  const params = new URL(req.url).searchParams;
  const result = await queryActivity(parseActivityFilter(params), Number(params.get("page")) || 1);

  // Alamat diterjemahkan jadi nama formasi atau paket saat ditampilkan
  const needsFormasi = [...result.entries, ...result.today.top].some((e) => e.path?.startsWith("/formasi/"));
  const [ds, bank] = await Promise.all([needsFormasi ? getDataset() : null, readBankStore()]);
  const formasi = new Map(ds?.list.map((f) => [`/formasi/${f.id}`, `${prettyJabatan(f.jabatan.nama)} · ${f.instansi.nama}`]) ?? []);
  const packages = new Map(bank.packages.map((p) => [`/tryout/${p.slug}`, p.title]));
  const entries = result.entries.map((e) => ({
    ...e, detail: (e.path && (formasi.get(e.path) ?? packages.get(e.path) ?? PAGES[e.path])) || e.detail || e.path || "",
  }));
  const top = result.today.top.map((t) => ({ ...t, label: formasi.get(t.path) ?? packages.get(t.path) ?? PAGES[t.path] ?? t.path }));
  return NextResponse.json({ ...result, today: { ...result.today, top }, entries }, { headers: { "Cache-Control": "private, no-store" } });
});
