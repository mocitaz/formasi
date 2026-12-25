"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Briefcase, Check, Loader2, MapPin, Pencil, Search } from "lucide-react";
import { InstansiLogo } from "@/components/InstansiLogo";
import type { SessionUser } from "@/lib/auth/session";
import { fmtRasio, num } from "@/lib/format";
import { prettyJabatan } from "@/lib/normalize";
import { TargetCompetition } from "./TargetCompetition";
import type { DashboardInstansiOption, DashboardSeatInfo } from "./types";

type FormasiPickerItem = {
  id: string;
  jabatan: { nama: string; slug: string };
  instansi: { nama: string; slug: string };
  lokasi: { nama: string };
  jumlah: number;
  gaji?: { min: number | null; max: number | null };
  prodi: Array<{ label: string; slug: string; jenjang: string }>;
  terbukaSemuaJurusan: string[];
};

function fmtGaji(min: number | null, max: number | null): string | null {
  if (!min && !max) return null;
  const toJt = (v: number) => `${(v / 1_000_000).toFixed(1).replace(/\.0$/, "").replace(".", ",")} jt`;
  if (min && max && min !== max) return `Rp ${toJt(min)}–${toJt(max)}`;
  return `Rp ${toJt(max ?? min ?? 0)}`;
}

export function DashboardTarget({ user, seatInfo, instansiOptions }: {
  user: Pick<SessionUser, "targetInstansiSlug" | "targetFormasiId" | "prodiLabel">;
  seatInfo: DashboardSeatInfo | null;
  instansiOptions: DashboardInstansiOption[];
}) {
  const router = useRouter();
  const prodiLabel = user.prodiLabel ?? "";
  const [targetInstansiSlug, setTargetInstansiSlug] = useState(user.targetInstansiSlug ?? "");
  const [targetFormasiId, setTargetFormasiId] = useState<string>(user.targetFormasiId ?? "");
  const [instansiSearch, setInstansiSearch] = useState("");
  const [formasiSearch, setFormasiSearch] = useState("");
  const [matchProdiOnly, setMatchProdiOnly] = useState(false);
  // Live formasi list for selected instansi + collapsible picker when target already chosen
  const [editingTarget, setEditingTarget] = useState<boolean>(() => !seatInfo);
  const [instansiFormasi, setInstansiFormasi] = useState<FormasiPickerItem[]>([]);
  const [formasiError, setFormasiError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [formasiLoading, setFormasiLoading] = useState(false);
  const [savingTargetId, setSavingTargetId] = useState<string | null>(null);
  const [targetMsg, setTargetMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const selectedInstansi = useMemo(
    () => instansiOptions.find((i) => i.slug === targetInstansiSlug) ?? null,
    [instansiOptions, targetInstansiSlug],
  );

  // Fetch formasi list whenever user picks an instansi on the Target tab (only when picker is open)
  useEffect(() => {
    if ((!editingTarget && seatInfo) || !targetInstansiSlug) {
      setInstansiFormasi([]);
      return;
    }
    let alive = true;
    setFormasiError(false);
    setFormasiLoading(true);
    fetch(`/api/formasi?instansi=${encodeURIComponent(targetInstansiSlug)}&limit=250`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Gagal memuat formasi"))))
      .then((json) => {
        if (!alive) return;
        const rows = Array.isArray(json?.data) ? (json.data as FormasiPickerItem[]) : [];
        setInstansiFormasi(rows);
      })
      .catch(() => {
        if (alive) { setInstansiFormasi([]); setFormasiError(true); }
      })
      .finally(() => {
        if (alive) setFormasiLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [editingTarget, targetInstansiSlug, retry, seatInfo]);

  const filteredInstansi = useMemo(() => {
    const q = instansiSearch.trim().toLowerCase();
    const list = q
      ? instansiOptions.filter(
          (i) => i.nama.toLowerCase().includes(q) || i.singkatan.toLowerCase().includes(q),
        )
      : [...instansiOptions].sort((a, b) => b.totalKuota - a.totalKuota);
    const top = list.slice(0, 9);
    // Instansi yang sedang dipilih tetap terlihat walau di luar sembilan kuota terbesar
    const selected = q ? null : instansiOptions.find((i) => i.slug === targetInstansiSlug);
    return selected && !top.includes(selected) ? [selected, ...top] : top;
  }, [instansiOptions, instansiSearch, targetInstansiSlug]);

  const filteredFormasi = useMemo(() => {
    const q = formasiSearch.trim().toLowerCase();
    const userProdiLower = prodiLabel.trim().toLowerCase();
    return instansiFormasi
      .filter((f) => {
        if (matchProdiOnly && userProdiLower) {
          const matchesProdi = f.prodi.some((p) => p.label.toLowerCase().includes(userProdiLower));
          const isAllSlta = userProdiLower.includes("slta") && f.terbukaSemuaJurusan.includes("SLTA");
          if (!matchesProdi && !isAllSlta) return false;
        }
        if (q) {
          const hit =
            f.jabatan.nama.toLowerCase().includes(q) ||
            f.lokasi.nama.toLowerCase().includes(q);
          if (!hit) return false;
        }
        return true;
      })
      .slice(0, 30);
  }, [instansiFormasi, formasiSearch, matchProdiOnly, prodiLabel]);

  const handleSelectTargetFormasi = async (f: FormasiPickerItem) => {
    setSavingTargetId(f.id);
    setTargetMsg(null);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetFormasiId: f.id,
          targetInstansiSlug: f.instansi.slug,
          targetInstansiNama: f.instansi.nama,
        }),
      });
      if (!res.ok) {
        setTargetMsg({ ok: false, text: "Gagal menyimpan formasi target." });
        return;
      }
      setTargetFormasiId(f.id);
      setTargetInstansiSlug(f.instansi.slug);
      setEditingTarget(false);
      setTargetMsg({
        ok: true,
        text: `Target aktif diubah ke ${prettyJabatan(f.jabatan.nama)}.`,
      });
      router.refresh();
    } catch {
      setTargetMsg({ ok: false, text: "Koneksi bermasalah." });
    } finally {
      setSavingTargetId(null);
    }
  };

  const salary = seatInfo && fmtGaji(seatInfo.gajiMin, seatInfo.gajiMax);
  const agency = instansiOptions.find(inst => inst.slug === seatInfo?.instansiSlug);
  return (
    <div className="min-w-0 space-y-4 sm:space-y-5 [overflow-wrap:anywhere] max-sm:[&_input]:text-base">
      {seatInfo ? (
        <>
          <div className="grid gap-4 sm:gap-5 min-[80rem]:grid-cols-[minmax(0,1fr)_320px]">
            <header className="relative flex min-h-[208px] min-w-0 items-center overflow-hidden rounded-[20px] bg-maroon-800 p-4 text-white sm:p-6">
              <div aria-hidden className="absolute inset-y-0 right-0 w-[46%] bg-maroon-600 [clip-path:polygon(26%_0,100%_0,100%_100%,0_100%)]" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/hero/peserta-cpns.webp" alt="" className="pointer-events-none absolute right-0 bottom-0 h-[62%] w-[34%] object-contain object-bottom sm:right-4 sm:h-[92%]" />
              <div className="relative w-full min-w-0">
                <div className="flex items-center gap-2.5 sm:w-[64%]">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-maroon-800">
                    <InstansiLogo logo={agency?.logo ?? null} nama={seatInfo.instansiNama} singkatan={agency?.singkatan ?? seatInfo.instansiNama} size={26} />
                  </span>
                  <p className="text-xs font-medium text-maroon-50 sm:text-[13px]">{seatInfo.instansiNama}</p>
                </div>
                <div className="w-[66%] sm:w-[64%]">
                  <h1 className="mt-2.5 text-lg leading-tight font-bold tracking-tight sm:text-[24px]">{seatInfo.jabatan}</h1>
                  <p className="mt-1.5 flex items-start gap-1.5 text-xs text-maroon-100"><MapPin aria-hidden className="mt-px size-3.5 shrink-0" />{seatInfo.lokasi}</p>
                  {salary && <p className="mt-1 flex items-center gap-1.5 text-xs text-maroon-100"><Briefcase aria-hidden className="size-3.5 shrink-0" />Gaji {salary}</p>}
                </div>
                <div className="mt-3 flex items-center gap-1.5 text-[13px] font-semibold">
                  <button type="button" aria-expanded={editingTarget} onClick={() => {
                    if (editingTarget) {
                      setTargetInstansiSlug(user.targetInstansiSlug ?? "");
                      setInstansiSearch("");
                      setFormasiSearch("");
                    }
                    setEditingTarget(!editingTarget);
                  }} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-white px-4 text-maroon-700 hover:bg-maroon-50">
                    <Pencil size={15} aria-hidden />{editingTarget ? "Tutup" : "Ganti target"}
                  </button>
                  <Link href={`/formasi/${seatInfo.formasiId}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 hover:bg-white/10">Detail <ArrowRight size={15} aria-hidden /></Link>
                </div>
              </div>
            </header>

            <section className="flex flex-col justify-center gap-3 rounded-[20px] bg-white p-3 shadow-[0_3px_18px_#401a2008] sm:p-5">
              <h2 className="text-sm font-semibold tracking-tight max-sm:px-1 sm:text-base">Peta persaingan</h2>
              <dl className="grid grid-cols-3 divide-x divide-slate-100 text-center tabular-nums min-[80rem]:grid-cols-1 min-[80rem]:divide-x-0 min-[80rem]:divide-y min-[80rem]:text-left">
                {[
                  { label: "Kursi", value: num(seatInfo.kuota) },
                  { label: "Est. pelamar", value: num(seatInfo.competition?.estimasi.pelamarMid) },
                  { label: "Rasio", value: seatInfo.competition?.estimasi.rasioMid == null ? "—" : fmtRasio(seatInfo.competition.estimasi.rasioMid) },
                ].map((item) => (
                  <div key={item.label} className="px-1 min-[80rem]:flex min-[80rem]:items-baseline min-[80rem]:justify-between min-[80rem]:py-2.5">
                    <dt className="text-[11px] text-slate-500 min-[80rem]:text-[13px]">{item.label}</dt>
                    <dd className="mt-1 text-xl leading-none font-bold tracking-tight text-maroon-700 sm:text-2xl min-[80rem]:mt-0">{item.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
          {!editingTarget && <TargetCompetition target={seatInfo} />}
        </>
      ) : (
        <header className="relative flex min-h-[168px] items-center overflow-hidden rounded-[20px] bg-maroon-800 p-4 text-white sm:min-h-[200px] sm:p-6">
          <div aria-hidden className="absolute inset-y-0 right-0 w-[52%] bg-maroon-600 [clip-path:polygon(26%_0,100%_0,100%_100%,0_100%)]" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/hero/peserta-cpns.webp" alt="" className="pointer-events-none absolute right-0 bottom-0 h-[86%] w-[40%] object-contain object-bottom sm:right-4 sm:h-[94%]" />
          <div className="relative w-[62%]">
            <h1 className="text-xl leading-tight font-bold tracking-tight sm:text-[28px]">Pilih target formasi</h1>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-maroon-50 sm:text-sm">Lihat kuota dan prediksi pelamar per kursi.</p>
          </div>
        </header>
      )}
      {targetMsg ? (
        <p
          className={`rounded-2xl px-4 py-2.5 text-[12.5px] font-medium ${
            targetMsg.ok ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-900"
          }`}
        >
          {targetMsg.text}
        </p>
      ) : null}
      {/* B & C. Picker Instansi & Lowongan (hanya tampil jika belum punya target atau user klik Ganti Formasi) */}
      {editingTarget || !seatInfo ? (
        <div className="grid items-stretch gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          {/* B. Langkah 1: Cari & Pilih Instansi */}
          <div className="grid min-w-0 grid-cols-1 content-start gap-4 rounded-[20px] bg-white p-4 shadow-[0_3px_18px_#401a2008] sm:p-5">
            <div>
              <h3 className="text-[17px] tracking-tight font-semibold text-slate-900"><span className="mr-2 inline-grid size-7 place-items-center rounded-lg bg-maroon-50 text-sm text-maroon-600">1</span>Pilih instansi</h3>
              <p className="mt-0.5 text-[12px] leading-relaxed text-slate-500">
                Cari nama atau singkatan instansi tujuan.
              </p>
            </div>
            <div>
              <div className="relative">
                <Search
                  aria-hidden
                  className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="search"
                  value={instansiSearch}
                  onChange={(e) => setInstansiSearch(e.target.value)}
                  aria-label="Cari instansi" placeholder="Cari instansi…"
                  className="h-11 min-w-0 w-full rounded-xl border border-slate-200/90 bg-white pl-9 pr-4 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-maroon-600 focus:outline-none focus:ring-2 focus:ring-maroon-600/10"
                />
              </div>
              <div className="mt-3 grid max-h-72 grid-cols-1 gap-2 overflow-y-auto p-1 min-[480px]:grid-cols-2 sm:max-h-96 lg:grid-cols-1 xl:grid-cols-2">
                {!filteredInstansi.length && <p role="status" className="col-span-full rounded-xl bg-slate-50 p-4 text-sm text-slate-600">Instansi tidak ditemukan. Coba nama atau singkatan lain.</p>}
                {filteredInstansi.map((inst) => {
                  const active = targetInstansiSlug === inst.slug;
                  return (
                    <button
                      key={inst.slug}
                      aria-pressed={active}
                      title={inst.nama}
                      type="button"
                      onClick={() => {
                        setTargetInstansiSlug(inst.slug);
                        setFormasiSearch("");
                      }}
                      className={`flex items-center justify-between gap-2.5 rounded-2xl px-3 py-2.5 text-left transition-all ${
                        active
                          ? "bg-maroon-50 text-maroon-600 ring-1 ring-maroon-500"
                          : "bg-surface text-slate-900 ring-1 ring-slate-200/60 hover:bg-slate-200"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <InstansiLogo
                          logo={inst.logo}
                          nama={inst.nama}
                          singkatan={inst.singkatan}
                          size={28}
                        />
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-slate-900">
                            {inst.singkatan || inst.nama}
                          </p>
                          <p className="truncate text-[11px] tabular-nums text-slate-500">
                            {num(inst.totalKuota)} kuota
                          </p>
                        </div>
                      </div>
                      {active ? <Check aria-hidden className="size-4 shrink-0 text-slate-900" /> : null}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          {/* C. Langkah 2: Pilih Lowongan / Formasi di Instansi Terpilih */}
          <div className="grid min-w-0 grid-cols-1 content-start gap-4 rounded-[20px] bg-white p-4 shadow-[0_3px_18px_#401a2008] sm:p-5">
            <div>
              <h3 className="text-[17px] tracking-tight font-semibold text-slate-900"><span className="mr-2 inline-grid size-7 place-items-center rounded-lg bg-maroon-50 text-sm text-maroon-600">2</span>Pilih lowongan</h3>
              <p className="mt-0.5 text-[12px] leading-relaxed text-slate-500">
                {selectedInstansi
                  ? `Menampilkan daftar lowongan aktif di ${selectedInstansi.singkatan || selectedInstansi.nama}.`
                  : "Pilih instansi di langkah 1 untuk melihat daftar lowongannya."}
              </p>
            </div>
            <div>
              {!selectedInstansi ? (
                <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-600 lg:min-h-80">
                  <Briefcase size={32} aria-hidden className="text-maroon-600" />
                  Daftar lowongan akan muncul di sini.
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative min-w-[200px] flex-1">
                      <Search
                        aria-hidden
                        className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-400"
                      />
                      <input
                        type="search"
                        value={formasiSearch}
                        onChange={(e) => setFormasiSearch(e.target.value)}
                        aria-label="Cari jabatan atau lokasi" placeholder="Cari jabatan atau lokasi…"
                        className="h-11 min-w-0 w-full rounded-xl border border-slate-200/90 bg-white pl-9 pr-4 text-[12.5px] text-slate-900 placeholder:text-slate-400 focus:border-maroon-600 focus:outline-none focus:ring-2 focus:ring-maroon-600/10"
                      />
                    </div>
                    {prodiLabel ? (
                      <button
                        type="button"
                        aria-pressed={matchProdiOnly}
                        onClick={() => setMatchProdiOnly((v) => !v)}
                        className={`inline-flex h-9.5 items-center gap-1.5 rounded-xl px-3.5 text-[12px] font-medium transition-colors ${
                          matchProdiOnly
                            ? "bg-maroon-50 text-maroon-600 ring-1 ring-maroon-500"
                            : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                        }`}
                      >
                        <Briefcase aria-hidden className="size-3.5" />
                        Sesuai Prodi Saya
                      </button>
                    ) : null}
                  </div>
                  {formasiLoading ? (
                    <div className="flex items-center justify-center gap-2 rounded-2xl bg-surface py-8 text-[12.5px] text-slate-500">
                      <Loader2 aria-hidden className="size-4 animate-spin text-slate-900" />
                      Memuat daftar formasi…
                    </div>
                  ) : formasiError ? (
                    <div role="alert" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                      Gagal memuat lowongan. <button type="button" className="font-semibold underline" onClick={() => setRetry(v => v + 1)}>Coba lagi</button>
                    </div>
                  ) : filteredFormasi.length === 0 ? (
                    <div className="rounded-2xl bg-surface px-4 py-6 text-center text-[12.5px] text-slate-500">
                      Tidak ada lowongan yang cocok dengan pencarianmu.
                    </div>
                  ) : (
                    <div className="max-h-96 divide-y divide-slate-100 overflow-y-auto rounded-2xl border border-slate-200/80 bg-white">
                      {filteredFormasi.map((f) => {
                        const isCurrent = targetFormasiId === f.id;
                        const gaji = fmtGaji(f.gaji?.min ?? null, f.gaji?.max ?? null);
                        return (
                          <div
                            key={f.id}
                            className={`flex flex-col gap-3 px-4 py-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                              isCurrent ? "bg-maroon-50/50" : "hover:bg-slate-50"
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <p className="text-[16px] tracking-tight font-semibold text-slate-900">
                                {prettyJabatan(f.jabatan.nama)}
                              </p>
                              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-slate-500">
                                <span className="inline-flex min-w-0 items-center gap-1">
                                  <MapPin aria-hidden className="size-3 shrink-0 text-slate-400" />
                                  <span>{f.lokasi.nama}</span>
                                </span>
                                <span className="shrink-0 font-medium text-slate-900 tabular-nums">
                                  {num(f.jumlah)} kuota
                                </span>
                                {gaji ? <span className="shrink-0 tabular-nums">{gaji}</span> : null}
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={savingTargetId !== null || isCurrent}
                              onClick={() => void handleSelectTargetFormasi(f)}
                              className={`inline-flex h-11 min-w-[118px] shrink-0 items-center justify-center gap-1.5 rounded-full px-3.5 text-[12px] font-semibold transition-colors ${
                                isCurrent
                                  ? "bg-maroon-600 text-white"
                                  : "bg-maroon-50 text-maroon-700 hover:bg-maroon-100"
                              }`}
                            >
                              {savingTargetId === f.id ? (
                                <Loader2 aria-hidden className="size-3 animate-spin" />
                              ) : isCurrent ? (
                                <Check aria-hidden className="size-3.5" />
                              ) : null}
                              <span>{isCurrent ? "Target Aktif" : "Jadikan Target"}</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
