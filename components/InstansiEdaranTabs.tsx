"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { InstansiEdaranInfo } from "@/lib/timeline-types";

export type PadananInfo = {
  slug: string;
  status: "resmi" | "info" | "tidak_tersedia";
  sumberLabel?: string;
  sumberUrl?: string;
  catatan?: string;
};

const TABS = [["syarat", "Syarat"], ["skb", "Tahapan SKB"], ["dokumen", "Dokumen"]] as const;
type TabKey = (typeof TABS)[number][0];

const link = "inline-flex items-center gap-1 font-semibold text-maroon-700 hover:underline";
const sub = "text-[13.5px] font-semibold text-ink";

function Numbered({ items }: { items: string[] }) {
  return (
    <ol className="mt-2 divide-y divide-slate-100">
      {items.map((item, i) => (
        <li key={item} className="flex gap-3 py-3">
          <span className="w-5 shrink-0 text-slate-400 tabular-nums">{i + 1}</span>
          <span className="min-w-0">{item}</span>
        </li>
      ))}
    </ol>
  );
}

/** Ringkasan surat edaran instansi dalam tiga tab. Judul bagian dari halaman. */
export function InstansiEdaranTabs({ edaran, padanan, instansiSingkatan, officialUrl, officialLabel }: {
  edaran: InstansiEdaranInfo;
  padanan: PadananInfo | null;
  instansiSingkatan: string;
  officialUrl?: string | null;
  officialLabel?: string | null;
}) {
  const [tab, setTab] = useState<TabKey>("syarat");
  const portal = officialUrl || edaran.situsResmi;

  return (
    <>
      <p className="mt-1 text-[12.5px] text-slate-500">No. {edaran.nomorPengumuman}, {edaran.tanggalPengumuman}</p>
      <div role="tablist" aria-label="Isi surat edaran" className="mt-3 flex gap-6 border-b border-slate-200">
        {TABS.map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
            className={`-mb-px min-h-11 border-b-2 text-[13.5px] font-semibold transition-colors ${tab === key ? "border-maroon-600 text-maroon-700" : "border-transparent text-slate-500 hover:text-ink"}`}>
            {label}
          </button>
        ))}
      </div>

      <div role="tabpanel" className="mt-5 max-w-[72ch] space-y-6 text-[13.5px] leading-relaxed text-slate-600">
        {tab === "syarat" && (
          <>
            {edaran.rangkumanEksekutif.length > 0 && (
              <div className="space-y-2">
                {edaran.rangkumanEksekutif.slice(0, 3).map((item) => <p key={item}>{item}</p>)}
              </div>
            )}
            <div>
              <h3 className={sub}>Syarat khusus</h3>
              <Numbered items={edaran.persyaratanKhusus} />
            </div>
            <div>
              <h3 className={sub}>Padanan prodi</h3>
              <p className="mt-1.5">
                {padanan?.catatan ??
                  `Belum ada dokumen padanan khusus dari ${instansiSingkatan}. Nama program studi pada ijazah wajib sama persis dengan kualifikasi SSCASN.`}
              </p>
              {padanan?.sumberUrl && (
                <a href={padanan.sumberUrl} target="_blank" rel="noopener noreferrer" className={`${link} mt-2`}>
                  {padanan.sumberLabel || "Buka sumber padanan"} <ArrowUpRight aria-hidden className="size-3.5" />
                </a>
              )}
            </div>
          </>
        )}

        {tab === "skb" && (
          <>
            <p>
              Nilai akhir terdiri dari <strong className="font-semibold text-ink">40% SKD</strong> dan{" "}
              <strong className="font-semibold text-ink">60% SKB</strong>.{" "}
              <Link href="/skb" className={link}>Hitung nilai akhir</Link>
            </p>
            <div>
              <h3 className={sub}>Komponen SKB</h3>
              <Numbered items={edaran.tahapanDanBobot} />
            </div>
          </>
        )}

        {tab === "dokumen" && (
          <>
            <div>
              <h3 className={sub}>Dokumen yang diunggah</h3>
              <Numbered items={edaran.dokumenWajib} />
            </div>
            <div>
              <h3 className={sub}>Jadwal khusus</h3>
              <p className="mt-1.5">{edaran.jadwalKhusus}</p>
              {portal && (
                <a href={portal} target="_blank" rel="noopener noreferrer" className={`${link} mt-2`}>
                  {officialLabel || "Portal resmi instansi"} <ArrowUpRight aria-hidden className="size-3.5" />
                </a>
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
}
