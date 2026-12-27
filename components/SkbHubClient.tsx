"use client";

import { useState } from "react";
import Link from "next/link";
import { Dropdown, DropdownOption } from "@/components/Dropdown";

export type SkbInstansi = { slug: string; nama: string; komponen: string[] };

/** Porsi CAT di dalam SKB yang dipakai di surat edaran 2026. */
const BOBOT_CAT = [100, 90, 80, 70, 65, 60, 50];
const labelBobot = (cat: number) => (cat === 100 ? "100% CAT, tanpa Non-CAT" : `${cat}% CAT, ${100 - cat}% Non-CAT`);
const desimal = (v: number) => v.toFixed(2).replace(".", ",");

function Geser({ id, label, min, max, value, onChange }: { id: string; label: string; min: number; max: number; value: number; onChange: (v: number) => void }) {
  return (
    <div>
      <div className="flex items-baseline justify-between text-[13.5px]">
        <label htmlFor={id} className="font-medium text-ink">{label}</label>
        <span className="text-slate-500 tabular-nums"><strong className="text-[16px] font-semibold text-ink">{value}</strong> dari {max}</span>
      </div>
      <input id={id} type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))}
        className="mt-3 h-6 w-full accent-maroon-600" />
    </div>
  );
}

/** Nilai akhir = 40% SKD + 60% SKB, keduanya diubah dulu ke skala 100. */
export function KalkulatorSkb() {
  const [skd, setSkd] = useState(415);
  const [skbCat, setSkbCat] = useState(380);
  const [bobot, setBobot] = useState(100);
  const [nonCat, setNonCat] = useState(80);

  const skbGabungan = (skbCat / 500) * bobot + nonCat * ((100 - bobot) / 100);
  const dariSkd = (skd / 550) * 100 * 0.4;
  const dariSkb = skbGabungan * 0.6;

  return (
    <section aria-label="Kalkulator nilai akhir" className="grid rounded-2xl border border-slate-200 bg-white lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-7 p-5 sm:p-8">
        <h2 className="text-[17px] font-semibold tracking-tight text-ink">Hitung nilai akhir</h2>
        <Geser id="nilai-skd" label="Nilai SKD" min={0} max={550} value={skd} onChange={setSkd} />
        <Geser id="nilai-skb" label="Nilai SKB CAT" min={0} max={500} value={skbCat} onChange={setSkbCat} />
        <div>
          <p className="mb-2 text-[13.5px] font-medium text-ink">Bobot di dalam SKB</p>
          <Dropdown variant="field" title="Bobot SKB" value={labelBobot(bobot)}>
            {(close) => (
              <ul role="listbox" aria-label="Bobot SKB">
                {BOBOT_CAT.map((b) => (
                  <DropdownOption key={b} selected={b === bobot} onSelect={() => { setBobot(b); close(); }}>{labelBobot(b)}</DropdownOption>
                ))}
              </ul>
            )}
          </Dropdown>
        </div>
        {bobot < 100 && <Geser id="nilai-noncat" label="Nilai SKB Non-CAT" min={0} max={100} value={nonCat} onChange={setNonCat} />}
      </div>
      <div className="border-t border-slate-200 p-5 sm:p-8 lg:border-t-0 lg:border-l">
        <p className="text-[12.5px] text-slate-500">Perkiraan nilai akhir</p>
        <p className="mt-1.5 text-[40px] leading-none font-semibold tracking-tight text-ink tabular-nums" aria-live="polite">{desimal(dariSkd + dariSkb)}</p>
        <p className="mt-2 text-[12.5px] text-slate-500">dari 100</p>
        <dl className="mt-6 divide-y divide-slate-100 border-t border-slate-100 text-[13px]">
          <div className="flex justify-between py-2.5"><dt className="text-slate-500">SKD, bobot 40%</dt><dd className="font-medium tabular-nums">{desimal(dariSkd)}</dd></div>
          <div className="flex justify-between py-2.5"><dt className="text-slate-500">SKB, bobot 60%</dt><dd className="font-medium tabular-nums">{desimal(dariSkb)}</dd></div>
        </dl>
        <Link href="/tryout?jenis=skb" className="mt-5 flex h-11 items-center justify-center rounded-full bg-maroon-600 text-sm font-medium text-white hover:bg-maroon-700">
          Latihan SKB
        </Link>
      </div>
    </section>
  );
}

/** Komponen SKB dari surat edaran tiap instansi. */
export function KomponenSkb({ list }: { list: SkbInstansi[] }) {
  const [slug, setSlug] = useState(list[0].slug);
  const [q, setQ] = useState("");
  const aktif = list.find((i) => i.slug === slug) ?? list[0];

  return (
    <section aria-label="Komponen SKB per instansi" className="grid gap-x-16 gap-y-6 md:grid-cols-[320px_minmax(0,1fr)]">
      <div>
        <h2 className="text-[17px] font-semibold tracking-tight text-ink">Komponen SKB per instansi</h2>
        <p className="mt-1.5 mb-4 text-[13.5px] leading-relaxed text-slate-500">Bobot dan tes tambahan menurut surat edaran 2026.</p>
        <Dropdown variant="field" title="Pilih instansi" value={aktif.nama}
          search={{ value: q, onChange: setQ, placeholder: "Cari instansi" }}>
          {(close) => (
            <ul role="listbox" aria-label="Instansi">
              {list.filter((i) => i.nama.toLowerCase().includes(q.trim().toLowerCase())).map((i) => (
                <DropdownOption key={i.slug} selected={i.slug === slug} onSelect={() => { setSlug(i.slug); close(); }}>{i.nama}</DropdownOption>
              ))}
            </ul>
          )}
        </Dropdown>
      </div>
      <div className="min-w-0">
        {aktif.komponen.length > 0 ? (
          <ul className="divide-y divide-slate-100 text-[14px] leading-relaxed text-slate-600">
            {aktif.komponen.map((k) => <li key={k} className="py-3.5 first:pt-0">{k}</li>)}
          </ul>
        ) : (
          <p className="text-[14px] text-slate-600">Rincian SKB belum tercantum di surat edaran instansi ini.</p>
        )}
        <Link href={`/instansi/${aktif.slug}`} className="mt-3 inline-flex min-h-9 items-center text-[13.5px] font-medium text-maroon-700 hover:underline">Lihat surat edaran lengkap</Link>
      </div>
    </section>
  );
}
