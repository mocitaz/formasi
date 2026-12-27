"use client";

import { useEffect, useState } from "react";
import { num } from "@/lib/format";
import type { SeoAdvisorReport } from "@/lib/seo/advisor";
import type { SeoOpportunity } from "@/lib/seo/opportunities";
import { Button } from "./ui";

const KIND: Record<SeoOpportunity["kind"], string> = {
  judul: "Ubah judul",
  deskripsi: "Ubah deskripsi",
  isi: "Lengkapi isi",
  tautan: "Tambah tautan",
  baru: "Halaman baru",
};
const DONE_KEY = "admin_seo_selesai";
const DAY = 86_400_000;
/** Google butuh waktu membaca ulang halaman; sesudah ini sarannya boleh muncul lagi bila masih relevan. */
const WATCH_DAYS = 28;
const SHOWN = 4;

type Done = { at: number; label: string; path: string | null; ctr: number | null; position: number | null };

function readDone(): Record<string, Done> {
  try {
    const all = JSON.parse(localStorage.getItem(DONE_KEY) ?? "{}") as Record<string, Done>;
    return Object.fromEntries(Object.entries(all).filter(([, d]) => Date.now() - d.at < WATCH_DAYS * DAY));
  } catch {
    return {};
  }
}

const pct = (n: number) => `${n.toFixed(1).replace(".", ",")}%`;
const pos = (n: number) => String(n).replace(".", ",");

/** Saran per halaman, diurutkan dari perkiraan tambahan klik terbesar. */
export function SeoOpportunities({ advisor, days, ready, pending, onCheck }: {
  advisor: SeoAdvisorReport;
  days: number;
  /** Search Console terhubung tanpa galat. */
  ready: boolean;
  pending: boolean;
  onCheck: (path: string) => void;
}) {
  const [done, setDone] = useState<Record<string, Done>>({});
  const [all, setAll] = useState(false);
  useEffect(() => setDone(readDone()), []);

  const save = (next: Record<string, Done>) => {
    setDone(next);
    try {
      localStorage.setItem(DONE_KEY, JSON.stringify(next));
    } catch {
      /* penyimpanan browser tidak tersedia: tanda hanya berlaku sampai halaman ditutup */
    }
  };
  const finish = (o: SeoOpportunity) => {
    const stat = o.path ? advisor.pageStats[o.path] : undefined;
    save({ ...done, [o.id]: { at: Date.now(), label: o.label, path: o.path, ctr: stat?.ctr ?? null, position: stat?.position ?? null } });
  };
  const undo = (id: string) => {
    const next = { ...done };
    delete next[id];
    save(next);
  };

  const open = advisor.opportunities.filter((o) => !done[o.id]);
  const watched = Object.entries(done).sort((a, b) => b[1].at - a[1].at);

  return (
    <section>
      <h2 className="text-[12.5px] font-semibold text-slate-900">Kerjakan dulu</h2>
      <p className="mt-0.5 text-[12px] text-slate-500">
        Diurutkan dari perkiraan tambahan klik terbesar per {days} hari.
        {advisor.skippedOfficial > 0 && ` ${num(advisor.skippedOfficial)} pencarian situs resmi seperti SSCASN dilewati.`}
      </p>
      {open.length === 0 ? (
        <p className="mt-3 text-[12px] text-slate-500">
          {ready ? "Belum ada peluang dengan data yang cukup. Coba rentang 30 hari." : "Hubungkan Search Console untuk mendapat saran per halaman."}
        </p>
      ) : (
        <ul className="mt-1 divide-y divide-slate-100">
          {open.slice(0, all ? undefined : SHOWN).map((o) => (
            <li key={o.id} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 py-4">
              <div className="min-w-0 flex-1 basis-72 text-[12px] leading-5 text-slate-500">
                <p className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <span className="text-[13px] font-medium text-slate-900 first-letter:uppercase">{o.label}</span>
                  <span className="font-medium text-emerald-700 tabular-nums">+{num(o.gain)} klik</span>
                </p>
                <p className="text-[11.5px] wrap-anywhere">
                  {KIND[o.kind]}
                  {o.path && <> · <a href={o.path} target="_blank" rel="noopener noreferrer" className="hover:text-maroon-700 hover:underline">{o.path}</a></>}
                </p>
                <p className="mt-2 text-[12.5px] text-slate-800">{pending && o.path ? "Memeriksa judul halaman…" : o.action}</p>
                {o.title && <p className="mt-1">Judul sekarang: {o.title}</p>}
                <ul className="mt-2 space-y-0.5 text-[11.5px] tabular-nums">
                  {o.queries.slice(0, 3).map((q) => (
                    <li key={`${q.query}|${q.path}`}>
                      <span className="text-slate-700">{q.query}</span> · {num(q.impressions)} impresi, posisi {pos(q.position)}, CTR {pct(q.ctr)}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex gap-2">
                {o.path && <Button size="sm" onClick={() => onCheck(o.path!)}>Cek halaman</Button>}
                <Button size="sm" onClick={() => finish(o)}>Selesai</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {open.length > SHOWN && (
        <button type="button" onClick={() => setAll((v) => !v)} className="min-h-9 text-[12px] font-medium text-maroon-700 hover:underline">
          {all ? "Tampilkan lebih sedikit" : `Lihat ${num(open.length - SHOWN)} saran lainnya`}
        </button>
      )}

      {watched.length > 0 && (
        <details className="mt-3 border-t border-slate-100 pt-2">
          <summary className="flex min-h-9 cursor-pointer items-center text-[12px] text-slate-600">Sedang dipantau ({num(watched.length)})</summary>
          <ul className="divide-y divide-slate-100">
            {watched.map(([id, d]) => {
              const now = d.path ? advisor.pageStats[d.path] : undefined;
              const age = Math.floor((Date.now() - d.at) / DAY);
              return (
                <li key={id} className="flex items-start justify-between gap-4 py-2.5 text-[12px] leading-5 text-slate-500">
                  <div className="min-w-0">
                    <p className="text-[12.5px] text-slate-900 first-letter:uppercase">{d.label}</p>
                    <p className="tabular-nums">
                      {age === 0 ? "Selesai hari ini" : `Selesai ${age} hari lalu`}
                      {now && d.ctr !== null && d.position !== null && <> · CTR {pct(d.ctr)} → {pct(now.ctr)} · posisi {pos(d.position)} → {pos(now.position)}</>}
                    </p>
                    {age < days + 2 && <p className="text-[11.5px]">Data {days} hari ini masih tercampur dengan masa sebelum diperbaiki.</p>}
                  </div>
                  <Button size="sm" onClick={() => undo(id)}>Batalkan</Button>
                </li>
              );
            })}
          </ul>
          <p className="pt-1 text-[11.5px] text-slate-500">Tanda selesai disimpan di browser ini selama {WATCH_DAYS} hari.</p>
        </details>
      )}
    </section>
  );
}
