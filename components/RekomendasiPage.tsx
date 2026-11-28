"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Search, X } from "lucide-react";
import { FormasiCard } from "./FormasiCard";
import { liteToCard } from "@/lib/card";
import { num } from "@/lib/format";
import { detectAdaptiveQuestions, recommendFormasi, type Prioritas, type ToeflType, type UserProfile } from "@/lib/recommend";
import { loadEngine } from "@/lib/search-client";
import type { PenempatanTipe, SearchIndexFile } from "@/lib/search-config";

const QUICK_PRODI = [
  { slug: "s1-informatika", label: "S-1 Informatika" },
  { slug: "s1-teknik-informatika", label: "S-1 Teknik Informatika" },
  { slug: "s1-hukum", label: "S-1 Hukum" },
  { slug: "s1-akuntansi", label: "S-1 Akuntansi" },
  { slug: "profesi-dokter", label: "Profesi Dokter" },
  { slug: "d3-keperawatan", label: "D-III Keperawatan" },
];

const INITIAL_PROFILE: UserProfile = {
  prodiSlug: "",
  usia: 25,
  prioritas: "seimbang",
  penempatan: "",
  provinsiSlug: "",
  punyaStr: true,
  toefl: "tidak",
  belumMenikah: true,
  siapFisik: true,
  tidakButaWarna: true,
  punyaBelaDiri: false,
  cumLaude: false,
  disabilitas: false,
  papua: false,
};

function TogglePair({
  label,
  hint,
  value,
  onChange,
  yesLabel = "Ya",
  noLabel = "Tidak",
}: {
  label: string;
  hint?: string;
  value: boolean | null;
  onChange: (v: boolean) => void;
  yesLabel?: string;
  noLabel?: string;
}) {
  return (
    <div>
      <div className="text-xs font-medium text-ink">{label}</div>
      {hint && <p className="mt-0.5 text-[11px] text-muted">{hint}</p>}
      <div className="mt-1.5 grid grid-cols-2 gap-1.5">
        {[
          { v: true, l: yesLabel },
          { v: false, l: noLabel },
        ].map((o) => {
          const on = value === o.v;
          return (
            <button
              key={String(o.v)}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(o.v)}
              className={`h-8 rounded-lg border text-xs font-medium transition-colors ${
                on ? "border-[#B91C1C] bg-[#B91C1C] text-white" : "border-line bg-white text-ink hover:border-ink/40"
              }`}
            >
              {o.l}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function RekomendasiPage({ version }: { version: string | null }) {
  const [data, setData] = useState<SearchIndexFile | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile>(INITIAL_PROFILE);
  const [prodiQuery, setProdiQuery] = useState("");
  const [prodiOpen, setProdiOpen] = useState(false);
  const [limit, setLimit] = useState(20);

  useEffect(() => {
    loadEngine(version).then(
      ({ engine }) => setData(engine.data),
      (e: Error) => setErr(e.message),
    );
  }, [version]);

  const prodiList = useMemo(() => {
    if (!data) return [];
    const q = prodiQuery.trim().toLowerCase();
    const list = data.prodi.map(([slug, label, jenjang]) => ({ slug, label, jenjang }));
    if (!q) return list.slice(0, 30);
    return list.filter((p) => p.label.toLowerCase().includes(q) || p.slug.includes(q)).slice(0, 30);
  }, [data, prodiQuery]);

  const selectedProdi = useMemo(() => {
    if (!data || !profile.prodiSlug) return null;
    const hit = data.prodi.find((p) => p[0] === profile.prodiSlug);
    return hit ? { slug: hit[0], label: hit[1], jenjang: hit[2] } : null;
  }, [data, profile.prodiSlug]);

  const adaptive = useMemo(() => {
    if (!data || !profile.prodiSlug) return null;
    return detectAdaptiveQuestions(data, profile.prodiSlug);
  }, [data, profile.prodiSlug]);

  const result = useMemo(() => {
    if (!data || !profile.prodiSlug) return null;
    return recommendFormasi(data, profile);
  }, [data, profile]);

  const pickProdi = (slug: string, label: string) => {
    setProfile((p) => ({ ...p, prodiSlug: slug, provinsiSlug: "" }));
    setProdiQuery(label);
    setProdiOpen(false);
    setLimit(20);
  };

  const hasAdaptiveSpecial =
    adaptive &&
    (adaptive.askStr ||
      adaptive.askToefl ||
      adaptive.askBelumMenikah ||
      adaptive.askFisik ||
      adaptive.askButaWarna ||
      adaptive.askBelaDiri ||
      adaptive.askCumLaude ||
      adaptive.askDisabilitas ||
      adaptive.askPapua);

  const totalKuotaEligible = result ? result.eligible.reduce((a, x) => a + x.formasi.n, 0) : 0;

  return (
    <div className="container-page pb-16 pt-8">
      <header className="max-w-2xl">
        <p className="text-xs font-medium uppercase tracking-wider text-muted">Rekomendasi berbasis data SSCASN</p>
        <h1 className="mt-2 text-[30px] font-semibold leading-[1.08] tracking-[-0.035em] text-ink sm:text-[40px]">
          Cari formasi paling cocok untukmu
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-muted sm:text-base">
          Pilih jurusan persis sesuai ijazah. Pertanyaan syarat khusus (seperti STR, TOEFL, tinggi badan, atau jalur khusus) hanya akan muncul jika memang disyaratkan pada formasi jurusanmu.
        </p>
      </header>

      {err && <p className="mt-6 text-sm text-accent">Gagal memuat data: {err}</p>}

      <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-[350px_1fr]">
        {/* Panel Profil & Pertanyaan Adaptif */}
        <aside className="rounded-3xl border border-line/80 bg-surface/50 p-6 lg:sticky lg:top-20">
          <div className="space-y-5">
            {/* 1. Pilih Jurusan */}
            <div className="relative">
              <label htmlFor="prodi-input" className="block text-xs font-semibold uppercase tracking-wide text-muted">
                1. Jurusan sesuai ijazah
              </label>
              <div className="relative mt-2">
                <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
                <input
                  id="prodi-input"
                  type="text"
                  autoComplete="off"
                  value={prodiQuery}
                  onFocus={() => setProdiOpen(true)}
                  onChange={(e) => {
                    setProdiQuery(e.target.value);
                    setProdiOpen(true);
                    if (!e.target.value.trim()) setProfile((p) => ({ ...p, prodiSlug: "" }));
                  }}
                  placeholder={data ? "Ketik jurusan (mis. S-1 Informatika)" : "Memuat 609 jurusan…"}
                  disabled={!data}
                  className="h-10 w-full rounded-lg border border-line bg-white pl-9 pr-8 text-sm text-ink focus:border-[#B91C1C] focus:outline-none"
                />
                {prodiQuery && (
                  <button
                    type="button"
                    aria-label="Hapus jurusan"
                    onClick={() => {
                      setProdiQuery("");
                      setProfile((p) => ({ ...p, prodiSlug: "" }));
                      setProdiOpen(true);
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
                  >
                    <X className="size-4" />
                  </button>
                )}
              </div>

              {prodiOpen && data && (
                <ul className="absolute z-30 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-line bg-white py-1 shadow-lg">
                  {prodiList.map((p) => (
                    <li key={p.slug}>
                      <button
                        type="button"
                        onClick={() => pickProdi(p.slug, p.label)}
                        className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-surface ${
                          p.slug === profile.prodiSlug ? "bg-surface font-semibold text-[#B91C1C]" : "text-ink"
                        }`}
                      >
                        <span className="truncate">{p.label}</span>
                        <span className="shrink-0 text-[11px] text-muted">{p.jenjang}</span>
                      </button>
                    </li>
                  ))}
                  {prodiList.length === 0 && <li className="px-3 py-2 text-xs text-muted">Jurusan tidak ditemukan di data SSCASN saat ini.</li>}
                </ul>
              )}

              {!selectedProdi && data && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {QUICK_PRODI.filter((q) => data.prodi.some((p) => p[0] === q.slug)).map((q) => (
                    <button
                      key={q.slug}
                      type="button"
                      onClick={() => pickProdi(q.slug, q.label)}
                      className="rounded-md border border-line bg-surface/60 px-2 py-1 text-[11px] text-ink hover:border-[#B91C1C] hover:text-[#B91C1C]"
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              )}

              {selectedProdi && adaptive && (
                <p className="mt-2 text-xs text-muted">
                  Ditemukan <strong className="num font-semibold text-ink">{num(adaptive.totalDirect)}</strong> formasi langsung
                  {adaptive.totalWildcard > 0 && (
                    <>
                      {" "}
                      + <strong className="num font-semibold text-ink">{num(adaptive.totalWildcard)}</strong> semua jurusan
                    </>
                  )}
                  .
                </p>
              )}
            </div>

            {/* 2. Profil Dasar & Prioritas */}
            {selectedProdi && adaptive && (
              <>
                <div className="space-y-3.5 border-t border-line pt-4">
                  <div className="text-xs font-semibold uppercase tracking-wide text-muted">2. Profil & prioritas</div>

                  <div className="grid grid-cols-[100px_1fr] items-end gap-3">
                    <div>
                      <label htmlFor="rek-usia" className="block text-xs font-medium text-ink">
                        Usia (tahun)
                      </label>
                      <input
                        id="rek-usia"
                        inputMode="numeric"
                        value={profile.usia ?? ""}
                        onChange={(e) => {
                          const v = e.target.value.replace(/\D/g, "").slice(0, 2);
                          setProfile((p) => ({ ...p, usia: v ? Number(v) : null }));
                        }}
                        placeholder="25"
                        className="num mt-1 h-9 w-full rounded-lg border border-line px-2.5 text-sm focus:border-[#B91C1C] focus:outline-none"
                      />
                    </div>
                    <div>
                      <span className="block text-xs font-medium text-ink">Prioritas ranking</span>
                      <div className="mt-1 grid grid-cols-3 gap-1">
                        {(
                          [
                            ["seimbang", "Seimbang"],
                            ["peluang", "Peluang"],
                            ["gaji", "Gaji"],
                          ] as [Prioritas, string][]
                        ).map(([k, l]) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() => setProfile((p) => ({ ...p, prioritas: k }))}
                            className={`h-9 rounded-lg border text-xs font-medium transition-colors ${
                              profile.prioritas === k ? "border-ink bg-ink text-white" : "border-line text-ink hover:border-ink/40"
                            }`}
                          >
                            {l}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-medium text-ink">Tipe penempatan</span>
                    <div className="mt-1.5 grid grid-cols-4 gap-1">
                      {(
                        [
                          ["", "Semua"],
                          ["pusat", "Pusat"],
                          ["regional", "Regional"],
                          ["daerah", "Daerah"],
                        ] as ["" | PenempatanTipe, string][]
                      ).map(([k, l]) => (
                        <button
                          key={k || "all"}
                          type="button"
                          onClick={() => setProfile((p) => ({ ...p, penempatan: k }))}
                          className={`h-8 rounded-lg border text-[11px] font-medium transition-colors ${
                            profile.penempatan === k ? "border-[#B91C1C] bg-[#B91C1C] text-white" : "border-line text-ink hover:border-ink/40"
                          }`}
                        >
                          {l}
                        </button>
                      ))}
                    </div>
                  </div>

                  {adaptive.availableProvinsi.length > 0 && (
                    <div>
                      <label htmlFor="rek-prov" className="block text-xs font-medium text-ink">
                        Filter provinsi (opsional)
                      </label>
                      <select
                        id="rek-prov"
                        value={profile.provinsiSlug}
                        onChange={(e) => setProfile((p) => ({ ...p, provinsiSlug: e.target.value }))}
                        className="mt-1 h-9 w-full rounded-lg border border-line bg-white px-2.5 text-xs text-ink focus:border-[#B91C1C] focus:outline-none"
                      >
                        <option value="">Semua provinsi ({adaptive.availableProvinsi.length})</option>
                        {adaptive.availableProvinsi.map((pv) => (
                          <option key={pv.slug} value={pv.slug}>
                            {pv.nama}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {/* 3. Pertanyaan Adaptif (HANYA MUNCUL JIKA RELEVAN) */}
                {hasAdaptiveSpecial && (
                  <div className="space-y-4 border-t border-line pt-4">
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wide text-muted">3. Syarat khusus jurusan ini</div>
                      <p className="mt-0.5 text-[11px] text-muted">Pertanyaan otomatis disesuaikan dengan syarat formasi {selectedProdi.label}.</p>
                    </div>

                    {adaptive.askStr && (
                      <TogglePair
                        label="Punya STR (Surat Tanda Registrasi) aktif?"
                        hint="Sebagian formasi kesehatan untuk jurusan ini mewajibkan STR."
                        value={profile.punyaStr}
                        onChange={(v) => setProfile((p) => ({ ...p, punyaStr: v }))}
                        yesLabel="Punya STR"
                        noLabel="Belum punya"
                      />
                    )}

                    {adaptive.askToefl && (
                      <div>
                        <label htmlFor="rek-toefl" className="block text-xs font-medium text-ink">
                          Sertifikat Bahasa Inggris (TOEFL / IELTS / TOEIC)
                        </label>
                        <p className="mt-0.5 text-[11px] text-muted">Ada formasi di jurusan ini yang mensyaratkan sertifikat bahasa.</p>
                        <select
                          id="rek-toefl"
                          value={profile.toefl}
                          onChange={(e) => setProfile((p) => ({ ...p, toefl: e.target.value as ToeflType }))}
                          className="mt-1.5 h-9 w-full rounded-lg border border-line bg-white px-2.5 text-xs text-ink focus:border-[#B91C1C] focus:outline-none"
                        >
                          <option value="tidak">Belum punya sertifikat</option>
                          <option value="itp">Punya TOEFL ITP / PBT</option>
                          <option value="ibt">Punya TOEFL iBT</option>
                          <option value="ielts">Punya IELTS</option>
                          <option value="toeic">Punya TOEIC</option>
                        </select>
                      </div>
                    )}

                    {adaptive.askBelumMenikah && (
                      <TogglePair
                        label="Status belum pernah menikah?"
                        value={profile.belumMenikah}
                        onChange={(v) => setProfile((p) => ({ ...p, belumMenikah: v }))}
                        yesLabel="Belum menikah"
                        noLabel="Sudah menikah"
                      />
                    )}

                    {adaptive.askFisik && (
                      <TogglePair
                        label="Memenuhi syarat tinggi badan & BMI?"
                        hint="Ada formasi yang mewajibkan surat dokter berisi tinggi badan & BMI."
                        value={profile.siapFisik}
                        onChange={(v) => setProfile((p) => ({ ...p, siapFisik: v }))}
                        yesLabel="Ya, memenuhi"
                        noLabel="Tidak / ragu"
                      />
                    )}

                    {adaptive.askButaWarna && (
                      <TogglePair
                        label="Tidak buta warna?"
                        value={profile.tidakButaWarna}
                        onChange={(v) => setProfile((p) => ({ ...p, tidakButaWarna: v }))}
                      />
                    )}

                    {adaptive.askBelaDiri && (
                      <TogglePair
                        label="Punya sertifikat bela diri resmi?"
                        value={profile.punyaBelaDiri}
                        onChange={(v) => setProfile((p) => ({ ...p, punyaBelaDiri: v }))}
                      />
                    )}

                    {(adaptive.askCumLaude || adaptive.askDisabilitas || adaptive.askPapua) && (
                      <div className="space-y-2 pt-1">
                        <div className="text-xs font-medium text-ink">Jalur khusus yang memenuhi syarat</div>
                        {adaptive.askCumLaude && (
                          <label className="flex cursor-pointer items-center gap-2 text-xs text-ink">
                            <input
                              type="checkbox"
                              checked={profile.cumLaude}
                              onChange={(e) => setProfile((p) => ({ ...p, cumLaude: e.target.checked }))}
                              className="size-4 accent-[#B91C1C]"
                            />
                            Lulusan Terbaik (Cum Laude, PT & Prodi Akreditasi A/Unggul)
                          </label>
                        )}
                        {adaptive.askDisabilitas && (
                          <label className="flex cursor-pointer items-center gap-2 text-xs text-ink">
                            <input
                              type="checkbox"
                              checked={profile.disabilitas}
                              onChange={(e) => setProfile((p) => ({ ...p, disabilitas: e.target.checked }))}
                              className="size-4 accent-[#B91C1C]"
                            />
                            Penyandang Disabilitas
                          </label>
                        )}
                        {adaptive.askPapua && (
                          <label className="flex cursor-pointer items-center gap-2 text-xs text-ink">
                            <input
                              type="checkbox"
                              checked={profile.papua}
                              onChange={(e) => setProfile((p) => ({ ...p, papua: e.target.checked }))}
                              className="size-4 accent-[#B91C1C]"
                            />
                            Putra/Putri Papua
                          </label>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </aside>

        {/* Panel Hasil Rekomendasi */}
        <section className="min-w-0">
          {!selectedProdi && (
            <div className="rounded-xl border border-dashed border-line bg-surface/50 p-10 text-center">
              <h2 className="text-lg font-semibold text-ink">Mulai dengan memilih jurusan ijazahmu</h2>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-muted">
                Sistem akan langsung memeriksa seluruh formasi yang menerima jurusanmu, menyaring syarat wajib agar aman dari TMS, lalu mengurutkan rekomendasi terbaik.
              </p>
            </div>
          )}

          {selectedProdi && result && data && (
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-4">
                <div>
                  <h2 className="text-lg font-semibold text-ink">
                    <span className="num text-2xl text-[#B91C1C]">{num(result.eligible.length)}</span> formasi direkomendasikan
                  </h2>
                  <p className="mt-0.5 text-xs text-muted">
                    Total <span className="num font-medium text-ink">{num(totalKuotaEligible)}</span> kuota cocok untuk {selectedProdi.label} ·{" "}
                    <Link href={`/jurusan/${selectedProdi.slug}`} className="underline underline-offset-2 hover:text-ink">
                      Lihat halaman jurusan
                    </Link>
                  </p>
                </div>
              </div>

              {result.eligible.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-dashed border-line bg-surface/60 p-8 text-center text-sm text-muted">
                  Tidak ada formasi yang memenuhi semua filter profil Anda saat ini. Coba longgarkan pilihan penempatan/provinsi atau cek daftar formasi yang tersaring di bawah.
                </div>
              ) : (
                <ol className="mt-5 space-y-3">
                  {result.eligible.slice(0, limit).map((item, idx) => (
                    <li
                      key={item.formasi.id}
                      className="rounded-2xl border border-line/80 bg-white px-5 pt-4 pb-1 transition-all duration-150 hover:border-ink/25"
                    >
                      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
                        <span
                          className={`num rounded-full px-2.5 py-0.5 font-semibold ${
                            idx === 0 ? "bg-ink text-white" : "border border-line bg-surface text-ink"
                          }`}
                        >
                          #{idx + 1} · {item.score}% cocok
                        </span>
                        {item.reasons.map((r) => (
                          <span key={r} className="inline-flex items-center gap-1 text-xs text-emerald-800">
                            <CheckCircle2 aria-hidden className="size-3.5 shrink-0" />
                            {r}
                          </span>
                        ))}
                      </div>
                      <div className="[&>article]:border-b-0 [&>article]:pt-2">
                        <FormasiCard
                          f={liteToCard(data, item.formasi)}
                          highlight={[selectedProdi.slug]}
                          wildcardHit={item.viaWildcard}
                        />
                      </div>
                    </li>
                  ))}
                </ol>
              )}

              {result.eligible.length > limit && (
                <button
                  type="button"
                  onClick={() => setLimit((l) => l + 20)}
                  className="mt-4 h-11 w-full rounded-full border border-line bg-white text-sm font-medium text-ink transition-colors hover:border-ink/40"
                >
                  Tampilkan {Math.min(20, result.eligible.length - limit)} rekomendasi lagi
                </button>
              )}

              {/* Formasi yang tidak memenuhi syarat (transparan supaya anti-TMS) */}
              {result.ineligible.length > 0 && (
                <details className="mt-10 rounded-xl border border-line bg-surface/40 p-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium text-ink">
                    <span className="inline-flex items-center gap-2">
                      <AlertCircle aria-hidden className="size-4 text-amber-700" />
                      {num(result.ineligible.length)} formasi lain tidak memenuhi syarat / di luar preferensi
                    </span>
                    <span className="text-xs text-muted">Lihat alasan</span>
                  </summary>
                  <ul className="mt-4 divide-y divide-line border-t border-line">
                    {result.ineligible.slice(0, 25).map((item) => {
                      const card = liteToCard(data, item.formasi);
                      return (
                        <li key={item.formasi.id} className="py-3">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <Link href={`/formasi/${item.formasi.id}`} className="text-sm font-medium text-ink hover:text-[#B91C1C]">
                              {card.jabatan} · <span className="font-normal text-muted">{card.instansi.nama}</span>
                            </Link>
                            <span className="num text-xs text-muted">{num(card.jumlah)} kuota</span>
                          </div>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {item.blockers.map((b) => (
                              <span key={b} className="rounded bg-red-50 px-2 py-0.5 text-[11px] font-medium text-[#B91C1C]">
                                {b}
                              </span>
                            ))}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </details>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
