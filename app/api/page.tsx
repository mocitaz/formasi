import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Code2, Download, Rss } from "lucide-react";
import { Breadcrumbs } from "@/components/ui";
import { getMeta } from "@/lib/data";
import { num, tanggalJam } from "@/lib/format";
import { SELEKSI_LABEL, SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "API JSON Publik & RSS Feed",
  description: `Dokumentasi API JSON read-only dan RSS feed perubahan formasi ${SELEKSI_LABEL} dari SSCASN BKN. Gratis, tanpa API key, mendukung CORS.`,
  alternates: { canonical: "/api" },
};

const PARAMS = [
  { name: "jurusan", contoh: "s1-informatika", desc: "Slug program studi (otomatis ikut menyertakan formasi 'Semua Jurusan' di jenjang yang sama)." },
  { name: "jabatan", contoh: "analis-hukum-ahli-pertama", desc: "Slug nama jabatan." },
  { name: "instansi", contoh: "kementerian-hukum", desc: "Slug nama instansi." },
  { name: "lokasi", contoh: "jawa-barat", desc: "Slug lokasi penempatan atau provinsi." },
  { name: "pengadaan", contoh: "CPNS", desc: "Jenis pengadaan (mis. CPNS)." },
  { name: "jenis", contoh: "UMUM", desc: "Jenis formasi (UMUM, LULUSAN TERBAIK, PENYANDANG DISABILITAS, dll.)." },
  { name: "ids", contoh: "id1,id2,id3", desc: "Daftar ID formasi dipisahkan koma (maks. 100 ID)." },
  { name: "limit", contoh: "100", desc: "Jumlah data per halaman (default 100, maksimal 5000)." },
  { name: "offset", contoh: "0", desc: "Posisi awal pagination (default 0)." },
];

export default async function ApiDocsPage() {
  const meta = await getMeta();
  const base = SITE_URL.replace(/\/+$/, "");

  return (
    <div className="container-page max-w-4xl pb-20 pt-6 sm:pt-8">
      <Breadcrumbs items={[{ label: "API Publik" }]} />

      <header className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[28px] font-semibold leading-[1.1] tracking-[-0.035em] text-ink sm:text-[36px]">API JSON Publik</h1>
          <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-muted">
            Endpoint read-only gratis tanpa API key dengan CORS terbuka (<code className="rounded bg-surface px-1.5 py-0.5 text-xs text-ink">*</code>). Data
            disinkronkan otomatis setiap jam dari API SSCASN BKN.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="/api/formasi/csv"
            download
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#DC2626] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#B91C1C]"
          >
            <Download aria-hidden className="size-4" />
            Unduh CSV
          </a>
          <a
            href="/api/formasi?limit=20"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-[13px] font-medium text-white transition-colors hover:bg-ink/85"
          >
            <Code2 aria-hidden className="size-4" />
            Buka JSON
            <ArrowUpRight aria-hidden className="size-4" />
          </a>
          <a
            href="/terbaru/feed.xml"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-white px-4 text-[13px] font-medium text-ink transition-colors hover:bg-surface"
          >
            <Rss aria-hidden className="size-4 text-[#DC2626]" />
            RSS Feed
          </a>
        </div>
      </header>

      {meta && (
        <dl className="mt-6 grid grid-cols-2 gap-y-4 border-y border-[#F0F0F3] py-4 sm:grid-cols-3 sm:divide-x sm:divide-[#F0F0F3]">
          <div className="sm:pr-6">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">Total formasi</dt>
            <dd className="mt-1 text-[22px] font-semibold tabular-nums text-ink">{num(meta.rows)}</dd>
          </div>
          <div className="sm:px-6">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">Total kuota</dt>
            <dd className="mt-1 text-[22px] font-semibold tabular-nums text-[#DC2626]">{num(meta.totalKuota)}</dd>
          </div>
          <div className="col-span-2 sm:col-span-1 sm:pl-6">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">Terakhir berubah</dt>
            <dd className="mt-1 text-[14px] font-semibold text-ink">{tanggalJam(meta.syncedAt)}</dd>
          </div>
        </dl>
      )}

      <section className="mt-8 rounded-[24px] bg-[#F5F5F7] p-3">
        <div className="px-2 pb-2 pt-1">
          <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-ink">Endpoint Formasi</h2>
        </div>
        <div className="rounded-2xl bg-white p-4 sm:p-5">
          <div className="space-y-2 font-mono text-[13px]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">GET</span>
              <code className="break-all font-semibold text-ink">{base}/api/formasi</code>
              <span className="font-sans text-[12px] text-muted">(JSON · paginasi)</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-red-50 px-2 py-0.5 text-[11px] font-bold text-[#B91C1C]">GET</span>
              <code className="break-all font-semibold text-ink">{base}/api/formasi/csv</code>
              <span className="font-sans text-[12px] text-muted">(CSV seluruh data · siap buka di Excel)</span>
            </div>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-[#F0F0F3] text-[11px] uppercase tracking-[0.08em] text-muted">
                <tr>
                  <th className="py-2 pr-4 font-semibold">Parameter</th>
                  <th className="py-2 pr-4 font-semibold">Contoh</th>
                  <th className="py-2 font-semibold">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5F5F7]">
                {PARAMS.map((p) => (
                  <tr key={p.name}>
                    <td className="whitespace-nowrap py-2.5 pr-4 font-mono text-[12.5px] font-semibold text-ink">{p.name}</td>
                    <td className="whitespace-nowrap py-2.5 pr-4 font-mono text-[12px] text-[#DC2626]">{p.contoh}</td>
                    <td className="py-2.5 text-muted">{p.desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="mt-6 rounded-[24px] bg-[#F5F5F7] p-3">
        <div className="px-2 pb-2 pt-1">
          <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-ink">Contoh Penggunaan</h2>
        </div>
        <div className="space-y-3 rounded-2xl bg-white p-4 sm:p-5">
          <div>
            <p className="text-[12px] font-medium text-muted">Ambil 20 formasi S-1 Informatika di Jawa Barat:</p>
            <pre className="mt-1.5 overflow-x-auto rounded-xl bg-[#0F172A] p-3.5 font-mono text-[12px] leading-relaxed text-slate-100">
              <code>{`curl -s "${base}/api/formasi?jurusan=s1-informatika&lokasi=jawa-barat&limit=20" | jq .`}</code>
            </pre>
          </div>
          <div>
            <p className="text-[12px] font-medium text-muted">Pantau perubahan terbaru lewat RSS Feed (bisa difilter per instansi atau jurusan):</p>
            <pre className="mt-1.5 overflow-x-auto rounded-xl bg-[#0F172A] p-3.5 font-mono text-[12px] leading-relaxed text-slate-100">
              <code>{`${base}/terbaru/feed.xml\n${base}/terbaru/feed.xml?instansi=kementerian-hukum\n${base}/terbaru/feed.xml?jurusan=s1-informatika`}</code>
            </pre>
          </div>
        </div>
      </section>

      <p className="mt-6 text-[12px] text-muted">
        Gunakan secara wajar (cache disarankan 1 jam). Lihat{" "}
        <Link href="/status" className="font-medium text-ink underline underline-offset-2">
          Status sinkronisasi
        </Link>{" "}
        untuk memantau jadwal pembaruan data terbaru.
      </p>
    </div>
  );
}
