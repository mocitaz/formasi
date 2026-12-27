"use client";

import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Search, X } from "lucide-react";
import type { InstansiEdaranInfo, TimelineMeta, TimelinePhase, TimelineStage } from "@/lib/timeline-types";
import { InstansiLogo } from "./InstansiLogo";
import { num } from "@/lib/format";

export type TimelineInstansiEnriched = InstansiEdaranInfo & {
  logo: string | null;
  liveKuota: number | null;
};

const DAY = 86_400_000;
/** Dua kolom di desktop, dibaca dari atas ke bawah lalu ke kanan. */
const COLUMNS: TimelinePhase[][] = [["Pendaftaran", "Administrasi", "SKD"], ["SKB", "Kelulusan & NIP"]];

const HEADING = "text-[16px] font-semibold tracking-tight text-ink";
const PANEL = "min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:sticky lg:top-20 lg:order-last";
const LAYOUT = "grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-x-16";
const PRIMARY = "flex h-11 items-center justify-center rounded-full bg-maroon-600 text-white hover:bg-maroon-700";
const SECONDARY = "flex h-11 items-center justify-center rounded-full border border-slate-300 hover:bg-slate-50";

const startOf = (s: TimelineStage) => new Date(`${s.startDate}T00:00:00+07:00`).getTime();
const endOf = (s: TimelineStage) => new Date(`${s.endDate}T23:59:59+07:00`).getTime();
const isDone = (s: TimelineStage, now: number) => now > endOf(s);
const isActive = (s: TimelineStage, now: number) => now >= startOf(s) && !isDone(s, now);
const daysToStart = (s: TimelineStage, now: number) => Math.ceil((startOf(s) - now) / DAY);

function countdown(ms: number): string {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(sec / 86400);
  const clock = [Math.floor((sec % 86400) / 3600), Math.floor((sec % 3600) / 60), sec % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
  return days > 0 ? `${days} hari ${clock}` : clock;
}

function stageLabel(s: TimelineStage, now: number): string {
  if (isDone(s, now)) return "Selesai";
  if (!isActive(s, now)) return `H-${daysToStart(s, now)}`;
  const left = Math.floor((endOf(s) - now) / DAY);
  return left === 0 ? "Hari terakhir" : `${left} hari lagi`;
}

export function TimelineHubClient({ meta, stages, instansiList, serverNow }: {
  meta: TimelineMeta;
  stages: TimelineStage[];
  instansiList: TimelineInstansiEnriched[];
  /** Waktu server, supaya HTML awal sudah berisi status tahap yang benar. */
  serverNow: number;
}) {
  const sp = useSearchParams();
  const selected = instansiList.find((i) => i.slug === sp.get("instansi")) ?? null;
  const tab = selected || sp.get("tab") === "edaran" ? "edaran" : "jadwal";
  const topRef = useRef<HTMLDivElement>(null);

  // Ganti alamat tanpa memuat ulang; tombol kembali di browser tetap berfungsi
  const go = (e: MouseEvent, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    window.history.pushState(null, "", href);
    if ((topRef.current?.getBoundingClientRect().top ?? 0) < 0) topRef.current?.scrollIntoView();
  };

  return (
    <div ref={topRef} className="scroll-mt-20">
      <nav aria-label="Informasi CPNS" className="flex gap-7 border-b border-slate-200">
        {([["jadwal", "/informasi", "Jadwal"], ["edaran", "/informasi?tab=edaran", "Surat edaran"]] as const).map(([key, href, label]) => (
          <a key={key} href={href} onClick={(e) => go(e, href)} aria-current={tab === key ? "page" : undefined}
            className={`-mb-px inline-flex min-h-11 items-center border-b-2 text-[14px] font-semibold transition-colors ${
              tab === key ? "border-maroon-600 text-maroon-700" : "border-transparent text-slate-500 hover:text-ink"
            }`}>
            {label}
          </a>
        ))}
      </nav>

      <div hidden={tab !== "jadwal"} className="pt-5">
        <Jadwal meta={meta} stages={stages} serverNow={serverNow} />
      </div>
      <div hidden={tab !== "edaran" || selected !== null} className="pt-5">
        <DaftarEdaran list={instansiList} go={go} />
      </div>
      {selected && (
        <div className="pt-5">
          <Edaran key={selected.slug} info={selected} go={go} />
        </div>
      )}
    </div>
  );
}

type Go = (e: MouseEvent, href: string) => void;

function Jadwal({ meta, stages, serverNow }: { meta: TimelineMeta; stages: TimelineStage[]; serverNow: number }) {
  const [now, setNow] = useState(serverNow);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1_000);
    return () => clearInterval(id);
  }, []);

  const active = stages.filter((s) => isActive(s, now));
  const next = stages.find((s) => startOf(s) > now);
  const done = stages.filter((s) => isDone(s, now)).length;

  return (
    <div className="space-y-10">
      <section aria-label="Tahap saat ini" className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
        <ul className="grid min-w-0 flex-1 gap-x-10 gap-y-4 sm:grid-cols-2 lg:flex lg:gap-14">
          {active.map((s) => (
            <li key={s.no} className="min-w-0">
              <p className="text-[14.5px] font-semibold text-ink">{s.kegiatan}</p>
              <p className="mt-0.5 text-[13px] text-slate-500 tabular-nums">
                Tutup dalam <span className="font-semibold text-maroon-700">{countdown(endOf(s) - now)}</span>
              </p>
            </li>
          ))}
          {next && (
            <li className="min-w-0">
              <p className="text-[14.5px] font-semibold text-ink">{next.kegiatan}</p>
              <p className="mt-0.5 text-[13px] text-slate-500 tabular-nums">Mulai {daysToStart(next, now)} hari lagi</p>
            </li>
          )}
        </ul>
        <a href={meta.pdfPath} download className={`${PRIMARY} shrink-0 px-6 text-sm font-medium`}>Unduh jadwal BKN</a>
      </section>

      <section aria-labelledby="jadwal-heading">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="jadwal-heading" className={HEADING}>Jadwal seleksi</h2>
          <p className="shrink-0 text-[12.5px] text-slate-500 tabular-nums">{done} dari {stages.length} tahap selesai</p>
        </div>
        <div className="mt-6 grid grid-cols-1 gap-x-16 gap-y-8 md:grid-cols-2 lg:gap-x-20">
          {COLUMNS.map((phases) => (
            <div key={phases[0]} className="min-w-0 space-y-8">
              {phases.map((phase) => (
                <div key={phase}>
                  <h3 className="border-b border-slate-200 pb-2.5 text-[13.5px] font-semibold text-ink">{phase}</h3>
                  <ol className="mt-1.5">
                    {stages.filter((s) => s.phase === phase).map((s) => {
                      const on = isActive(s, now);
                      const past = isDone(s, now);
                      return (
                        <li key={s.no} className="flex items-baseline justify-between gap-4 py-2 text-[13.5px]">
                          <div className="min-w-0">
                            <p className={past ? "text-slate-400" : on ? "font-semibold text-maroon-700" : s.isHighlight ? "font-semibold text-ink" : "text-ink"}>{s.kegiatan}</p>
                            <p className={`mt-0.5 text-[12.5px] ${past ? "text-slate-400" : "text-slate-500"}`}>{s.jadwalText}</p>
                          </div>
                          <span className={`shrink-0 text-[12.5px] tabular-nums ${on ? "font-semibold text-maroon-700" : past ? "text-slate-400" : "text-slate-500"}`}>
                            {stageLabel(s, now)}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              ))}
            </div>
          ))}
        </div>
        <p className="mt-8 text-[12.5px] leading-relaxed text-slate-500">
          Sumber: Surat Kepala BKN Nomor {meta.nomorSurat}, {meta.tanggalSurat} ({meta.dasarHukum}).
        </p>
      </section>
    </div>
  );
}

function DaftarEdaran({ list, go }: { list: TimelineInstansiEnriched[]; go: Go }) {
  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const key = q.trim().toLowerCase();
    if (!key) return list;
    return list.filter((i) => [i.namaResmi, i.singkatan, i.nomorPengumuman ?? ""].some((t) => t.toLowerCase().includes(key)));
  }, [list, q]);

  return (
    <section aria-label="Surat edaran instansi" className="space-y-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <label className="flex h-11 min-w-0 items-center gap-2.5 rounded-full border border-slate-200 bg-white px-4 focus-within:border-slate-400 md:w-[320px]">
          <Search aria-hidden className="size-4 shrink-0 text-slate-400" />
          <span className="sr-only">Cari instansi</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari instansi"
            className="min-w-0 flex-1 bg-transparent text-[13.5px] placeholder:text-slate-400 focus:outline-none" />
          {q && (
            <button type="button" onClick={() => setQ("")} aria-label="Hapus pencarian" className="text-slate-400 hover:text-ink">
              <X aria-hidden className="size-4" />
            </button>
          )}
        </label>
        <p aria-live="polite" className="text-[13px] text-slate-500 tabular-nums">
          <strong className="font-semibold text-ink">{shown.length}</strong> surat edaran
        </p>
      </div>

      {shown.length === 0 ? (
        <p className="py-14 text-center text-[13.5px] text-slate-500">Instansi tidak ditemukan. Coba kata kunci lain.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {shown.map((i) => {
            const href = `/informasi?instansi=${i.slug}`;
            const kuota = i.totalKuota ?? i.liveKuota;
            return (
              <li key={i.slug}>
                <a href={href} onClick={(e) => go(e, href)}
                  className="group flex h-full items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300">
                  <InstansiLogo logo={i.logo} nama={i.namaResmi} singkatan={i.singkatan} size={36} />
                  <span className="min-w-0">
                    <span className="line-clamp-2 text-[14px] leading-snug font-semibold text-ink group-hover:text-maroon-700">{i.namaResmi}</span>
                    <span className="mt-1 block text-[12.5px] text-slate-500 tabular-nums">
                      {i.singkatan}{kuota ? ` · ${num(kuota)} kuota` : ""}
                    </span>
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function Edaran({ info, go }: { info: TimelineInstansiEnriched; go: Go }) {
  const kuota = info.totalKuota ?? info.liveKuota;
  const facts = [["Nomor", info.nomorPengumuman], ["Tanggal", info.tanggalPengumuman]].filter(([, v]) => v);
  const bagian = ([
    ["Rangkuman", info.rangkumanEksekutif],
    ["Syarat khusus", info.persyaratanKhusus],
    ["Tahapan dan bobot", info.tahapanDanBobot],
    ["Dokumen yang diunggah", info.dokumenWajib],
  ] as const).filter(([, items]) => items.length > 0);

  return (
    <>
      <a href="/informasi?tab=edaran" onClick={(e) => go(e, "/informasi?tab=edaran")}
        className="inline-flex min-h-10 items-center gap-1.5 text-[13px] font-semibold text-slate-500 hover:text-ink">
        <ArrowLeft aria-hidden className="size-4" /> Semua instansi
      </a>
      <div className="mt-4 flex items-center gap-4">
        <InstansiLogo logo={info.logo} nama={info.namaResmi} singkatan={info.singkatan} size={44} />
        <div className="min-w-0">
          <h2 className="text-[19px] leading-snug font-semibold tracking-tight text-ink">{info.namaResmi}</h2>
          <p className="mt-0.5 text-[13px] text-slate-500">Surat edaran CPNS 2026</p>
        </div>
      </div>
      <div className={`${LAYOUT} mt-6 border-t border-slate-200 pt-7`}>
        <aside aria-label={`Ringkasan ${info.singkatan}`} className={PANEL}>
          {kuota ? (
            <>
              <p className="text-[12.5px] text-slate-500">Kuota</p>
              <p className="mt-1 text-[28px] leading-none font-semibold tracking-tight tabular-nums">{num(kuota)}</p>
            </>
          ) : null}
          {info.kuotaCatatan && <p className="mt-3 text-[13px] leading-relaxed text-slate-600">{info.kuotaCatatan}</p>}
          {facts.length > 0 && (
            <dl className="mt-5 divide-y divide-slate-100 border-t border-slate-100 text-[13px]">
              {facts.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-5 py-2.5">
                  <dt className="shrink-0 text-slate-500">{label}</dt>
                  <dd className="min-w-0 text-right font-medium break-words">{value}</dd>
                </div>
              ))}
            </dl>
          )}
          <div className="mt-4 space-y-2 text-sm font-medium">
            {info.pdfPath && <a href={info.pdfPath} download className={PRIMARY}>Unduh surat edaran</a>}
            <Link href={`/instansi/${info.slug}`} className={SECONDARY}>Lihat instansi</Link>
            {info.situsResmi && (
              <a href={info.situsResmi} target="_blank" rel="noopener noreferrer"
                className="flex h-10 items-center justify-center text-[13px] text-slate-500 hover:text-ink">Situs resmi</a>
            )}
          </div>
        </aside>

        <article className="min-w-0">
          {bagian.map(([judul, items]) => (
            <section key={judul} className="border-t border-slate-200 py-7 first:border-t-0 first:pt-0">
              <h3 className={HEADING}>{judul}</h3>
              <ol className="mt-2 max-w-[72ch] divide-y divide-slate-100 text-[13.5px] leading-relaxed text-slate-600">
                {items.map((item, n) => (
                  <li key={n} className="flex gap-3 py-3">
                    <span className="w-5 shrink-0 text-slate-400 tabular-nums">{n + 1}</span>
                    <span className="min-w-0">{item}</span>
                  </li>
                ))}
              </ol>
            </section>
          ))}
          {info.jadwalKhusus && (
            <section className="border-t border-slate-200 py-7">
              <h3 className={HEADING}>Jadwal khusus</h3>
              <p className="mt-2 max-w-[72ch] text-[13.5px] leading-relaxed text-slate-600">{info.jadwalKhusus}</p>
            </section>
          )}
          <p className="border-t border-slate-200 pt-4 text-[12.5px] leading-relaxed text-slate-500">
            Dirangkum dari pengumuman resmi {info.singkatan}. Cek lampiran jabatan di PDF asli sebelum mendaftar di SSCASN.
          </p>
        </article>
      </div>
    </>
  );
}
