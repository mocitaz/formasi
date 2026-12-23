"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  GraduationCap,
  ListOrdered,
  RotateCcw,
  Search,
  ShieldCheck,
  Target,
  X,
} from "lucide-react";
import { PageHead } from "./PageHead";
import { FormasiCard } from "./FormasiCard";
import { liteToCard } from "@/lib/card";
import { num } from "@/lib/format";
import {
  INITIAL_PROFILE,
  detectAdaptiveQuestions,
  recommendFormasi,
  type Akreditasi,
  type Breakdown,
  type LokasiMode,
  type Prioritas,
  type RecommendationItem,
  type ToeflType,
  type Tri,
  type UserProfile,
} from "@/lib/recommend";
import { loadEngine } from "@/lib/search-client";
import type { PenempatanTipe, SearchIndexFile } from "@/lib/search-config";

const QUICK_PRODI = [
  { slug: "s1-informatika", label: "S-1 Informatika" },
  { slug: "s1-hukum", label: "S-1 Hukum" },
  { slug: "s1-akuntansi", label: "S-1 Akuntansi" },
  { slug: "s1-manajemen", label: "S-1 Manajemen" },
  { slug: "d3-keperawatan", label: "D-III Keperawatan" },
];

const triToStr = (v: Tri) => (v === null ? "" : String(v));
const strToTri = (v: string): Tri => (v === "" ? null : v === "true");

/* ------------------------------------------------------------------ */
/* Kontrol                                                             */
/* ------------------------------------------------------------------ */

/** Kontrol segmen bergaya iOS. value "" = belum dipilih. */
function Segmented({
  value,
  options,
  onChange,
  tone = "dark",
  className = "",
}: {
  value: string;
  options: { v: string; l: string }[];
  onChange: (v: string) => void;
  tone?: "dark" | "red";
  className?: string;
}) {
  return (
    <div
      className={`grid gap-1 rounded-xl bg-[#F5F5F7] p-1 ${className}`}
      style={{
        gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`,
      }}
    >
      {options.map((o) => {
        const on = value === o.v;
        return (
          <button
            key={o.v || "all"}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.v)}
            className={`h-8 truncate rounded-lg px-1.5 text-[12px] font-medium transition-all duration-200 ${
              on
                ? tone === "red"
                  ? "bg-maroon-600 text-white shadow-[0_6px_14px_-6px_rgba(166,51,60,0.6)]"
                  : "bg-white text-ink shadow-[0_4px_12px_-4px_rgba(15,23,42,0.25)]"
                : "text-ink/60 hover:text-ink"
            }`}
          >
            {o.l}
          </button>
        );
      })}
    </div>
  );
}

function Field({
  label,
  count,
  hint,
  children,
}: {
  label: string;
  count?: number;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[12.5px] font-medium text-ink">{label}</span>
        {count !== undefined && count > 0 && (
          <span className="shrink-0 text-[11px] text-muted tabular-nums">
            {num(count)} formasi
          </span>
        )}
      </div>
      {hint && (
        <p className="mt-0.5 text-[11.5px] leading-snug text-muted">{hint}</p>
      )}
      <div className="mt-2">{children}</div>
    </div>
  );
}

function TriField({
  label,
  count,
  hint,
  value,
  onChange,
  yes = "Ya",
  no = "Tidak",
}: {
  label: string;
  count?: number;
  hint?: string;
  value: Tri;
  onChange: (v: Tri) => void;
  yes?: string;
  no?: string;
}) {
  return (
    <Field label={label} count={count} hint={hint}>
      <Segmented
        value={triToStr(value)}
        options={[
          { v: "true", l: yes },
          { v: "false", l: no },
        ]}
        onChange={(v) => onChange(triToStr(value) === v ? null : strToTri(v))}
        tone="red"
      />
    </Field>
  );
}

function Step({
  n,
  title,
  hint,
  children,
}: {
  n: number;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl bg-white p-4">
      <div className="flex items-start gap-3">
        <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-ink text-[12px] font-bold text-white">
          {n}
        </span>
        <div className="min-w-0 flex-1 pt-0.5">
          <div className="text-[13.5px] font-semibold tracking-[-0.01em] text-ink">
            {title}
          </div>
          {hint && (
            <p className="mt-0.5 text-[11.5px] leading-snug text-muted">
              {hint}
            </p>
          )}
        </div>
      </div>
      <div className="mt-3.5 space-y-4">{children}</div>
    </div>
  );
}

function ScoreRing({ score, top }: { score: number; top: boolean }) {
  const r = 19;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative inline-flex size-12 shrink-0 items-center justify-center">
      <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90">
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          stroke="#F0F0F3"
          strokeWidth="4"
        />
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          stroke={top ? "#a6333c" : "#0F172A"}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.max(0, Math.min(100, score)) / 100)}
        />
      </svg>
      <span className="text-[13px] font-bold tabular-nums tracking-[-0.02em] text-ink">
        {score}
      </span>
    </span>
  );
}

function Meters({ b }: { b: Breakdown }) {
  const items: [string, number | null][] = [
    ["Peluang", b.peluang],
    ["Gaji", b.gaji],
    ["Kesesuaian", b.kesesuaian],
    ["Lokasi", b.lokasi],
  ];
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-4">
      {items
        .filter(([, v]) => v !== null)
        .map(([k, v]) => (
          <div key={k} className="min-w-0">
            <div className="flex items-baseline justify-between text-[10.5px]">
              <span className="font-medium uppercase tracking-[0.06em] text-muted">
                {k}
              </span>
              <span className="font-semibold text-ink tabular-nums">{v}</span>
            </div>
            <span
              aria-hidden
              className="mt-1 block h-1 overflow-hidden rounded-full bg-[#F0F0F3]"
            >
              <span
                className={`block h-full rounded-full ${v! >= 70 ? "bg-emerald-500" : v! >= 40 ? "bg-ink/70" : "bg-[#C7C7CC]"}`}
                style={{ width: `${Math.max(3, v!)}%` }}
              />
            </span>
          </div>
        ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function RekomendasiPage({ version }: { version: string | null }) {
  const [data, setData] = useState<SearchIndexFile | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile>(INITIAL_PROFILE);
  const [prodiQuery, setProdiQuery] = useState("");
  const [prodiOpen, setProdiOpen] = useState(false);
  const [limit, setLimit] = useState(20);
  const [tier, setTier] = useState<"all" | RecommendationItem["tier"]>("all");

  const set = <K extends keyof UserProfile>(k: K, v: UserProfile[K]) =>
    setProfile((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    let active = true;
    setData(null);
    setErr(null);
    loadEngine(version).then(
      ({ engine }) => { if (active) setData(engine.data); },
      (e: Error) => { if (active) setErr(e.message); },
    );
    return () => { active = false; };
  }, [version]);

  useEffect(() => setLimit(20), [profile, tier]);

  const prodiList = useMemo(() => {
    if (!data) return [];
    const q = prodiQuery.trim().toLowerCase();
    const list = data.prodi.map(([slug, label, jenjang]) => ({
      slug,
      label,
      jenjang,
    }));
    if (!q) return list.slice(0, 30);
    return list
      .filter((p) => p.label.toLowerCase().includes(q) || p.slug.includes(q))
      .slice(0, 30);
  }, [data, prodiQuery]);

  const selectedProdi = useMemo(() => {
    if (!data || !profile.prodiSlug) return null;
    const hit = data.prodi.find((p) => p[0] === profile.prodiSlug);
    return hit ? { slug: hit[0], label: hit[1], jenjang: hit[2] } : null;
  }, [data, profile.prodiSlug]);

  const q = useMemo(
    () =>
      data && profile.prodiSlug
        ? detectAdaptiveQuestions(data, profile.prodiSlug)
        : null,
    [data, profile.prodiSlug],
  );
  const result = useMemo(
    () => (data && profile.prodiSlug ? recommendFormasi(data, profile) : null),
    [data, profile],
  );

  const pickProdi = (slug: string, label: string) => {
    setProfile((p) => ({
      ...INITIAL_PROFILE,
      usia: p.usia,
      prioritas: p.prioritas,
      gajiMin: p.gajiMin,
      prodiSlug: slug,
    }));
    setProdiQuery(label);
    setProdiOpen(false);
    setTier("all");
  };

  // Kelengkapan profil: hanya pertanyaan yang relevan untuk jurusan ini
  const completeness = useMemo(() => {
    if (!q) return null;
    const items: boolean[] = [
      profile.usia !== null,
      profile.domisiliSlug !== "",
    ];
    if (q.str) items.push(profile.punyaStr !== null);
    if (q.bahasa)
      items.push(
        profile.toefl === "tidak" ||
          q.bahasaSkor.min500 + q.bahasaSkor.min550 === 0 ||
          !["itp", "ielts"].includes(profile.toefl) ||
          profile.toeflSkor !== null,
      );
    if (q.belumMenikah) items.push(profile.belumMenikah !== null);
    if (q.fisik) items.push(profile.siapFisik !== null);
    if (q.butaWarna) items.push(profile.tidakButaWarna !== null);
    if (q.penempatan) items.push(profile.bersediaPenempatan !== null);
    if (q.skck) items.push(profile.bisaSkck !== null);
    if (q.cumLaude && profile.cumLaude) items.push(profile.akreditasi !== "");
    return Math.round((items.filter(Boolean).length / items.length) * 100);
  }, [q, profile]);

  const hasSpecial =
    q &&
    (q.str ||
      q.bahasa ||
      q.belumMenikah ||
      q.fisik ||
      q.butaWarna ||
      q.penempatan ||
      q.skck ||
      q.sertifikat.length ||
      q.cumLaude ||
      q.disabilitas ||
      q.papua);

  const tierCounts = useMemo(() => {
    const c = { "Sangat cocok": 0, Cocok: 0, Alternatif: 0 } as Record<
      RecommendationItem["tier"],
      number
    >;
    for (const x of result?.eligible ?? []) c[x.tier]++;
    return c;
  }, [result]);
  const shownList = useMemo(
    () =>
      result
        ? tier === "all"
          ? result.eligible
          : result.eligible.filter((x) => x.tier === tier)
        : [],
    [result, tier],
  );
  const totalKuotaEligible = result
    ? result.eligible.reduce((a, x) => a + x.formasi.n, 0)
    : 0;
  const blockerSummary = useMemo(() => {
    const m = new Map<string, number>();
    for (const x of result?.ineligible ?? [])
      for (const b of x.blockers) m.set(b, (m.get(b) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [result]);

  const inputCls =
    "h-10 w-full rounded-xl bg-[#F5F5F7] px-3 text-[13px] text-ink placeholder:text-muted transition-all focus:bg-white focus:outline-none focus:ring-2 focus:ring-maroon-600/25";
  const checkCls =
    "flex cursor-pointer items-center gap-2.5 rounded-xl bg-[#F5F5F7] px-3 py-2.5 text-[12.5px] text-ink transition-colors has-[:checked]:bg-maroon-50 has-[:checked]:text-maroon-700";
  const skorBahasa =
    !!q &&
    q.bahasaSkor.min500 + q.bahasaSkor.min550 > 0 &&
    (profile.toefl === "itp" || profile.toefl === "ielts");

  return (
    <div className="container-page pb-20 pt-6 sm:pt-8">
      <PageHead
        crumb="Rekomendasi"
        eyebrow="Rekomendasi adaptif · anti-TMS"
        title={
          selectedProdi ? (
            <>
              Formasi terbaik untuk{" "}
              <span className="text-maroon-600">{selectedProdi.label}</span>
            </>
          ) : (
            "Formasi paling cocok untukmu."
          )
        }
        desc="Setiap formasi dicek terhadap syarat wajib resmi SSCASN (usia, STR, sertifikat, skor bahasa, jalur khusus), lalu diberi skor dari peluang, penghasilan, kesesuaian prodi, dan lokasi."
        actions={
          selectedProdi && (
            <button
              type="button"
              onClick={() => {
                setProfile(INITIAL_PROFILE);
                setProdiQuery("");
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#F5F5F7] px-3.5 font-medium text-ink transition-colors hover:bg-[#EDEDF0]"
            >
              <RotateCcw aria-hidden className="size-4" />
              Mulai ulang
            </button>
          )
        }
        stats={
          selectedProdi && result
            ? [
                {
                  k: "Direkomendasikan",
                  v: num(result.eligible.length),
                  tone: result.eligible.length ? "red" : "muted",
                },
                {
                  k: "Sangat cocok",
                  v: num(tierCounts["Sangat cocok"]),
                  tone: tierCounts["Sangat cocok"] ? "green" : "muted",
                },
                { k: "Kuota cocok", v: num(totalKuotaEligible) },
                {
                  k: "Tersaring",
                  v: num(result.ineligible.length),
                  tone: result.ineligible.length ? undefined : "muted",
                },
              ]
            : undefined
        }
      />

      {err && (
        <p className="mt-6 text-sm text-accent">Gagal memuat data: {err}</p>
      )}

      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[370px_1fr]">
        {/* ================= PROFIL ================= */}
        <aside className="rounded-[24px] bg-[#F5F5F7] p-3 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto [scrollbar-width:thin]">
          {completeness !== null && (
            <div className="mb-2 rounded-2xl bg-white px-4 py-3">
              <div className="flex items-baseline justify-between text-[12px]">
                <span className="font-medium text-ink">Kelengkapan profil</span>
                <span
                  className={`font-semibold tabular-nums ${completeness === 100 ? "text-emerald-600" : "text-ink"}`}
                >
                  {completeness}%
                </span>
              </div>
              <span
                aria-hidden
                className="mt-2 block h-1.5 overflow-hidden rounded-full bg-[#F0F0F3]"
              >
                <span
                  className={`block h-full rounded-full transition-all duration-500 ${completeness === 100 ? "bg-emerald-500" : "bg-maroon-600"}`}
                  style={{ width: `${completeness}%` }}
                />
              </span>
              <p className="mt-1.5 text-[11px] text-muted">
                {completeness === 100
                  ? "Hasil sudah paling presisi."
                  : "Jawab semua pertanyaan agar tidak ada syarat yang perlu dipastikan."}
              </p>
            </div>
          )}

          <div className="space-y-2">
            <Step
              n={1}
              title="Jurusan sesuai ijazah"
              hint="Ketik persis seperti tertulis di ijazah."
            >
              <div>
                <label htmlFor="prodi-input" className="sr-only">
                  Jurusan sesuai ijazah
                </label>
                <div className="relative">
                  <Search
                    aria-hidden
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
                  />
                  <input
                    id="prodi-input"
                    type="text"
                    autoComplete="off"
                    value={prodiQuery}
                    onFocus={() => setProdiOpen(true)}
                    onBlur={() => setTimeout(() => setProdiOpen(false), 150)}
                    onChange={(e) => {
                      setProdiQuery(e.target.value);
                      setProdiOpen(true);
                      if (!e.target.value.trim()) set("prodiSlug", "");
                    }}
                    placeholder={
                      data ? "mis. S-1 Informatika" : "Memuat data jurusan…"
                    }
                    disabled={!data}
                    className={`${inputCls} pl-9 pr-8`}
                  />
                  {prodiQuery && (
                    <button
                      type="button"
                      aria-label="Hapus jurusan"
                      onClick={() => {
                        setProdiQuery("");
                        set("prodiSlug", "");
                        setProdiOpen(true);
                      }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
                    >
                      <X className="size-4" />
                    </button>
                  )}
                </div>
                {prodiOpen && data && (
                  <ul className="mt-1.5 max-h-64 w-full overflow-y-auto rounded-2xl border border-[#EDEDF0] bg-white p-1 shadow-[0_12px_30px_-16px_rgba(15,23,42,0.25)] animate-fade [scrollbar-width:thin]">
                    {prodiList.map((p) => (
                      <li key={p.slug}>
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => pickProdi(p.slug, p.label)}
                          className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[13px] transition-colors hover:bg-[#F5F5F7] ${
                            p.slug === profile.prodiSlug
                              ? "font-semibold text-maroon-600"
                              : "text-ink"
                          }`}
                        >
                          <span className="truncate">{p.label}</span>
                          <span className="shrink-0 text-[11px] text-muted">
                            {p.jenjang}
                          </span>
                        </button>
                      </li>
                    ))}
                    {prodiList.length === 0 && (
                      <li className="px-3 py-2 text-[12px] text-muted">
                        Jurusan tidak ditemukan di data SSCASN saat ini.
                      </li>
                    )}
                  </ul>
                )}
              </div>

              {!selectedProdi && data && (
                <div className="flex flex-wrap gap-x-1 gap-y-1.5 text-[12px]">
                  <span className="mr-1 text-muted">Coba:</span>
                  {QUICK_PRODI.filter((x) =>
                    data.prodi.some((p) => p[0] === x.slug),
                  ).map((x, i) => (
                    <span key={x.slug} className="inline-flex items-center">
                      {i > 0 && (
                        <span aria-hidden className="mx-1 text-ink/20">
                          /
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => pickProdi(x.slug, x.label)}
                        className="font-semibold text-ink transition-colors hover:text-maroon-600"
                      >
                        {x.label}
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {selectedProdi && q && (
                <p className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-[12px] text-emerald-800">
                  <CheckCircle2 aria-hidden className="size-4 shrink-0" />
                  <span>
                    <strong className="font-semibold tabular-nums">
                      {num(q.totalDirect)}
                    </strong>{" "}
                    formasi langsung
                    {q.totalWildcard > 0 && (
                      <>
                        {" "}
                        +{" "}
                        <strong className="font-semibold tabular-nums">
                          {num(q.totalWildcard)}
                        </strong>{" "}
                        semua jurusan
                      </>
                    )}
                  </span>
                </p>
              )}
            </Step>

            {selectedProdi && q && (
              <Step
                n={2}
                title="Profil & preferensi"
                hint="Usia disaring keras; domisili dan gaji jadi preferensi."
              >
                <Field label="Usia saat mendaftar">
                  <input
                    aria-label="Usia"
                    inputMode="numeric"
                    value={profile.usia ?? ""}
                    onChange={(e) => {
                      const v = e.target.value.replace(/\D/g, "").slice(0, 2);
                      set("usia", v ? Number(v) : null);
                    }}
                    placeholder="mis. 25"
                    className={`${inputCls} max-w-[140px] tabular-nums`}
                  />
                </Field>

                {q.availableProvinsi.length > 0 && (
                  <Field
                    label="Provinsi domisili"
                    hint="Formasi dengan penempatan di provinsimu diberi nilai lokasi lebih tinggi."
                  >
                    <select
                      value={profile.domisiliSlug}
                      onChange={(e) => set("domisiliSlug", e.target.value)}
                      className={`${inputCls} cursor-pointer`}
                      aria-label="Provinsi domisili"
                    >
                      <option value="">Tidak dipilih</option>
                      {q.availableProvinsi.map((pv) => (
                        <option key={pv.slug} value={pv.slug}>
                          {pv.nama} ({num(pv.count)})
                        </option>
                      ))}
                    </select>
                    {profile.domisiliSlug && (
                      <Segmented
                        className="mt-2"
                        value={profile.lokasiMode}
                        options={[
                          { v: "semua", l: "Semua" },
                          { v: "utamakan", l: "Utamakan" },
                          { v: "hanya", l: "Hanya ini" },
                        ]}
                        onChange={(v) => set("lokasiMode", v as LokasiMode)}
                      />
                    )}
                  </Field>
                )}

                <Field label="Tipe penempatan">
                  <Segmented
                    value={profile.penempatan}
                    options={[
                      { v: "", l: "Semua" },
                      { v: "pusat", l: "Pusat" },
                      { v: "regional", l: "Regional" },
                      { v: "daerah", l: "Daerah" },
                    ]}
                    onChange={(v) =>
                      set("penempatan", v as "" | PenempatanTipe)
                    }
                  />
                </Field>

                <Field label="Penghasilan minimal">
                  <Segmented
                    value={String(profile.gajiMin)}
                    options={[
                      { v: "0", l: "Bebas" },
                      { v: "5000000", l: "≥ 5 jt" },
                      { v: "8000000", l: "≥ 8 jt" },
                      { v: "10000000", l: "≥ 10 jt" },
                    ]}
                    onChange={(v) => set("gajiMin", Number(v))}
                  />
                </Field>

                <Field label="Prioritas ranking">
                  <Segmented
                    value={profile.prioritas}
                    options={[
                      { v: "seimbang", l: "Seimbang" },
                      { v: "peluang", l: "Peluang" },
                      { v: "gaji", l: "Gaji" },
                      { v: "lokasi", l: "Lokasi" },
                    ]}
                    onChange={(v) => set("prioritas", v as Prioritas)}
                    tone="red"
                  />
                </Field>
              </Step>
            )}

            {selectedProdi && q && hasSpecial && (
              <Step
                n={3}
                title="Syarat khusus jurusan ini"
                hint="Hanya muncul jika disyaratkan formasi untuk jurusanmu. Angka di kanan = formasi yang terdampak."
              >
                {q.str > 0 && (
                  <TriField
                    label="Punya STR aktif?"
                    count={q.str}
                    value={profile.punyaStr}
                    onChange={(v) => set("punyaStr", v)}
                    yes="Punya"
                    no="Belum"
                  />
                )}

                {q.bahasa > 0 && (
                  <Field
                    label="Sertifikat bahasa Inggris"
                    count={q.bahasa}
                    hint={
                      q.bahasaSkor.min500 + q.bahasaSkor.min550 > 0
                        ? "Sebagian formasi mensyaratkan skor minimal TOEFL ITP / IELTS."
                        : undefined
                    }
                  >
                    <div className="grid grid-cols-[1fr_96px] gap-2">
                      <select
                        aria-label="Jenis sertifikat bahasa"
                        value={profile.toefl}
                        onChange={(e) =>
                          setProfile((p) => ({
                            ...p,
                            toefl: e.target.value as ToeflType,
                            toeflSkor: null,
                          }))
                        }
                        className={`${inputCls} cursor-pointer ${skorBahasa ? "" : "col-span-2"}`}
                      >
                        <option value="tidak">Belum punya</option>
                        <option value="itp">TOEFL ITP / PBT</option>
                        <option value="ibt">TOEFL iBT</option>
                        <option value="ielts">IELTS</option>
                        <option value="toeic">TOEIC</option>
                      </select>
                      {skorBahasa && (
                        <input
                          aria-label="Skor"
                          inputMode="decimal"
                          value={profile.toeflSkor ?? ""}
                          onChange={(e) => {
                            const v = e.target.value
                              .replace(",", ".")
                              .replace(/[^\d.]/g, "")
                              .slice(0, 4);
                            set("toeflSkor", v ? Number(v) : null);
                          }}
                          placeholder={
                            profile.toefl === "itp" ? "Skor" : "Band"
                          }
                          className={`${inputCls} tabular-nums`}
                        />
                      )}
                    </div>
                  </Field>
                )}

                {q.sertifikat.length > 0 && (
                  <Field
                    label="Sertifikat yang kamu miliki"
                    hint="Wajib di sebagian formasi, nilai tambah di formasi lain."
                  >
                    <div className="space-y-1.5">
                      {q.sertifikat.map((s) => (
                        <label key={s.id} className={checkCls}>
                          <input
                            type="checkbox"
                            checked={profile.sertifikat.includes(s.id)}
                            onChange={(e) =>
                              set(
                                "sertifikat",
                                e.target.checked
                                  ? [...profile.sertifikat, s.id]
                                  : profile.sertifikat.filter(
                                      (x) => x !== s.id,
                                    ),
                              )
                            }
                            className="size-4 accent-maroon-600"
                          />
                          <span className="min-w-0 flex-1">{s.label}</span>
                          <span className="shrink-0 text-[10.5px] font-medium text-muted">
                            {s.wajib
                              ? `wajib ${num(s.wajib)}`
                              : `+nilai ${num(s.opsional)}`}
                          </span>
                        </label>
                      ))}
                    </div>
                  </Field>
                )}

                {q.penempatan > 0 && (
                  <TriField
                    label="Bersedia ditempatkan di mana saja & tidak mutasi?"
                    count={q.penempatan}
                    value={profile.bersediaPenempatan}
                    onChange={(v) => set("bersediaPenempatan", v)}
                    yes="Bersedia"
                    no="Tidak"
                  />
                )}
                {q.skck > 0 && (
                  <TriField
                    label="Bisa mendapat SKCK berkelakuan baik?"
                    count={q.skck}
                    value={profile.bisaSkck}
                    onChange={(v) => set("bisaSkck", v)}
                  />
                )}
                {q.belumMenikah > 0 && (
                  <TriField
                    label="Status pernikahan"
                    count={q.belumMenikah}
                    value={profile.belumMenikah}
                    onChange={(v) => set("belumMenikah", v)}
                    yes="Belum menikah"
                    no="Sudah"
                  />
                )}
                {q.fisik > 0 && (
                  <TriField
                    label="Memenuhi tinggi badan & BMI?"
                    count={q.fisik}
                    value={profile.siapFisik}
                    onChange={(v) => set("siapFisik", v)}
                    yes="Memenuhi"
                    no="Tidak / ragu"
                  />
                )}
                {q.butaWarna > 0 && (
                  <TriField
                    label="Tidak buta warna?"
                    count={q.butaWarna}
                    value={profile.tidakButaWarna}
                    onChange={(v) => set("tidakButaWarna", v)}
                  />
                )}

                {(q.cumLaude > 0 || q.disabilitas > 0 || q.papua > 0) && (
                  <Field
                    label="Jalur khusus yang kamu penuhi"
                    hint="Pesaing jalur khusus jauh lebih sedikit."
                  >
                    <div className="space-y-1.5">
                      {q.cumLaude > 0 && (
                        <label className={checkCls}>
                          <input
                            type="checkbox"
                            checked={profile.cumLaude}
                            onChange={(e) => set("cumLaude", e.target.checked)}
                            className="size-4 accent-maroon-600"
                          />
                          <span className="flex-1">
                            Lulusan terbaik (cum laude)
                          </span>
                          <span className="text-[10.5px] font-medium text-muted">
                            {num(q.cumLaude)}
                          </span>
                        </label>
                      )}
                      {q.cumLaude > 0 && profile.cumLaude && (
                        <div>
                          <p className="mb-1.5 px-1 text-[11.5px] text-muted">
                            Akreditasi PT & prodi saat lulus
                          </p>
                          <Segmented
                            value={profile.akreditasi}
                            options={[
                              { v: "unggul", l: "A / Unggul" },
                              { v: "baik-sekali", l: "B / Baik Sekali" },
                              { v: "baik", l: "C / Baik" },
                            ]}
                            onChange={(v) => set("akreditasi", v as Akreditasi)}
                            tone="red"
                          />
                        </div>
                      )}
                      {q.disabilitas > 0 && (
                        <label className={checkCls}>
                          <input
                            type="checkbox"
                            checked={profile.disabilitas}
                            onChange={(e) =>
                              set("disabilitas", e.target.checked)
                            }
                            className="size-4 accent-maroon-600"
                          />
                          <span className="flex-1">Penyandang disabilitas</span>
                          <span className="text-[10.5px] font-medium text-muted">
                            {num(q.disabilitas)}
                          </span>
                        </label>
                      )}
                      {q.papua > 0 && (
                        <label className={checkCls}>
                          <input
                            type="checkbox"
                            checked={profile.papua}
                            onChange={(e) => set("papua", e.target.checked)}
                            className="size-4 accent-maroon-600"
                          />
                          <span className="flex-1">Putra/Putri Papua</span>
                          <span className="text-[10.5px] font-medium text-muted">
                            {num(q.papua)}
                          </span>
                        </label>
                      )}
                    </div>
                  </Field>
                )}
              </Step>
            )}
          </div>
        </aside>

        {/* ================= HASIL ================= */}
        <section className="min-w-0">
          {!selectedProdi && (
            <div className="rounded-[24px] bg-[#F5F5F7] p-3">
              <div className="rounded-2xl bg-white px-6 py-10 sm:px-10">
                <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-maroon-50 text-maroon-600">
                  <Target aria-hidden className="size-5" />
                </span>
                <h2 className="mt-4 text-[20px] font-semibold tracking-[-0.03em] text-ink">
                  Mulai dengan memilih jurusan ijazahmu
                </h2>
                <p className="mt-1.5 max-w-lg text-[13.5px] leading-relaxed text-muted">
                  Rekomendasi dihitung langsung di browser dari seluruh data
                  formasi SSCASN. Tidak ada data profil yang dikirim ke server.
                </p>
                <ol className="mt-7 grid gap-3 sm:grid-cols-3">
                  {[
                    {
                      icon: GraduationCap,
                      t: "Cocokkan jurusan",
                      d: "Semua formasi yang menerima ijazahmu persis 1-to-1.",
                    },
                    {
                      icon: ShieldCheck,
                      t: "Cek syarat wajib",
                      d: "Usia, STR, sertifikat, skor bahasa, jalur khusus: yang berisiko TMS dipisah.",
                    },
                    {
                      icon: ListOrdered,
                      t: "Skor & urutkan",
                      d: "Peluang, gaji, kesesuaian, dan lokasi dalam satu skor 0–100.",
                    },
                  ].map((s, i) => (
                    <li key={s.t} className="rounded-2xl bg-[#F5F5F7] p-4">
                      <div className="flex items-center justify-between">
                        <s.icon aria-hidden className="size-5 text-ink" />
                        <span className="text-[11px] font-bold text-muted tabular-nums">
                          0{i + 1}
                        </span>
                      </div>
                      <div className="mt-3 text-[13.5px] font-semibold text-ink">
                        {s.t}
                      </div>
                      <p className="mt-1 text-[12px] leading-snug text-muted">
                        {s.d}
                      </p>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}

          {selectedProdi && result && data && (
            <div>
              <div className="rounded-[24px] bg-[#F5F5F7] p-3">
                <div
                  role="tablist"
                  aria-label="Tingkat kecocokan"
                  className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-2 [scrollbar-width:none]"
                >
                  {(
                    [
                      ["all", "Semua", result.eligible.length, ""],
                      [
                        "Sangat cocok",
                        "Sangat cocok",
                        tierCounts["Sangat cocok"],
                        "bg-emerald-500",
                      ],
                      ["Cocok", "Cocok", tierCounts.Cocok, "bg-ink"],
                      [
                        "Alternatif",
                        "Alternatif",
                        tierCounts.Alternatif,
                        "bg-[#C7C7CC]",
                      ],
                    ] as const
                  ).map(([v, l, n, dot]) => {
                    const on = tier === v;
                    return (
                      <button
                        key={v}
                        role="tab"
                        aria-selected={on}
                        onClick={() => setTier(v)}
                        className={`inline-flex h-9 shrink-0 items-center gap-2 rounded-xl px-3 text-[13px] font-medium transition-all duration-200 ${
                          on
                            ? "bg-white text-ink shadow-[0_6px_16px_-8px_rgba(15,23,42,0.35)]"
                            : "text-ink/65 hover:bg-white/60 hover:text-ink"
                        }`}
                      >
                        {dot && (
                          <span
                            aria-hidden
                            className={`size-2 rounded-full ${dot}`}
                          />
                        )}
                        {l}
                        <span
                          className={`tabular-nums ${on ? "text-ink/50" : "text-muted"}`}
                        >
                          {num(n)}
                        </span>
                      </button>
                    );
                  })}
                  <Link
                    href={`/cari?jurusan=${selectedProdi.slug}`}
                    className="group ml-auto hidden shrink-0 items-center gap-1 self-center px-2 text-[12px] text-muted hover:text-ink sm:inline-flex"
                  >
                    Lihat di Cari Formasi
                    <ChevronRight
                      aria-hidden
                      className="size-3.5 transition-transform group-hover:translate-x-0.5"
                    />
                  </Link>
                </div>

                {shownList.length === 0 ? (
                  <div className="rounded-2xl bg-white px-6 py-10 text-center text-[13px] text-muted">
                    Tidak ada formasi di kategori ini. Coba longgarkan
                    preferensi (domisili, penempatan, gaji) atau lihat formasi
                    yang tersaring di bawah.
                  </div>
                ) : (
                  <ol className="space-y-2">
                    {shownList.slice(0, limit).map((item) => {
                      const rank = result.eligible.indexOf(item);
                      return (
                        <li
                          key={item.formasi.id}
                          className="overflow-hidden rounded-2xl bg-white transition-shadow duration-300 hover:shadow-[0_14px_30px_-18px_rgba(15,23,42,0.3)]"
                        >
                          <div
                            className={`border-b border-[#F0F0F3] px-4 py-3 sm:px-5 ${rank === 0 ? "bg-maroon-50/60" : ""}`}
                          >
                            <div className="flex items-start gap-3">
                              <ScoreRing
                                score={item.score}
                                top={item.tier === "Sangat cocok"}
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-baseline gap-x-2 text-[12px]">
                                  <span className="font-semibold text-ink">
                                    #{rank + 1}
                                  </span>
                                  <span
                                    className={`font-semibold ${item.tier === "Sangat cocok" ? "text-emerald-700" : item.tier === "Cocok" ? "text-ink" : "text-muted"}`}
                                  >
                                    {item.tier}
                                  </span>
                                  {item.viaWildcard && (
                                    <span className="text-muted">
                                      · via semua jurusan
                                    </span>
                                  )}
                                </div>
                                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
                                  {item.reasons.map((r) => (
                                    <span
                                      key={r}
                                      className="inline-flex items-center gap-1 text-[11.5px] text-emerald-700"
                                    >
                                      <CheckCircle2
                                        aria-hidden
                                        className="size-3 shrink-0"
                                      />
                                      {r}
                                    </span>
                                  ))}
                                  {item.notes.map((r) => (
                                    <span
                                      key={r}
                                      className="inline-flex items-center gap-1 text-[11.5px] text-amber-700"
                                    >
                                      <AlertTriangle
                                        aria-hidden
                                        className="size-3 shrink-0"
                                      />
                                      {r}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            </div>
                            <div className="mt-3 sm:pl-[60px]">
                              <Meters b={item.breakdown} />
                            </div>
                          </div>
                          <FormasiCard
                            inset
                            f={liteToCard(data, item.formasi)}
                            highlight={[selectedProdi.slug]}
                            wildcardHit={item.viaWildcard}
                          />
                        </li>
                      );
                    })}
                  </ol>
                )}

                {shownList.length > limit && (
                  <button
                    type="button"
                    onClick={() => setLimit((l) => l + 20)}
                    className="group mt-2 flex h-11 w-full items-center justify-center gap-1.5 rounded-2xl bg-white text-[13px] font-medium text-ink transition-colors hover:bg-[#FAFAFB]"
                  >
                    Tampilkan {Math.min(20, shownList.length - limit)} lagi
                    <span className="text-muted">
                      · sisa {num(shownList.length - limit)}
                    </span>
                    <ChevronDown
                      aria-hidden
                      className="size-4 transition-transform group-hover:translate-y-0.5"
                    />
                  </button>
                )}
              </div>

              <p className="mt-3 px-2 text-[11.5px] leading-relaxed text-muted">
                Skor 0–100 menggabungkan{" "}
                <strong className="font-medium text-ink">peluang</strong> (kuota
                dibanding perkiraan pesaing),{" "}
                <strong className="font-medium text-ink">gaji</strong>,{" "}
                <strong className="font-medium text-ink">kesesuaian</strong>{" "}
                prodi, dan{" "}
                <strong className="font-medium text-ink">lokasi</strong>.
                Masing-masing berupa persentil di antara formasi untuk
                jurusanmu, dibobot sesuai prioritas. Ini perkiraan, bukan
                jaminan kelulusan.
              </p>

              {result.ineligible.length > 0 && (
                <details className="group/inel mt-4 rounded-[24px] bg-[#F5F5F7] p-3">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3.5 text-[13.5px] font-medium text-ink">
                    <span className="inline-flex items-center gap-2.5">
                      <span className="inline-flex size-8 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                        <AlertCircle aria-hidden className="size-4" />
                      </span>
                      <span>
                        <span className="tabular-nums">
                          {num(result.ineligible.length)}
                        </span>{" "}
                        formasi tersaring
                        <span className="block text-[12px] font-normal text-muted">
                          Tidak memenuhi syarat wajib atau di luar preferensi
                        </span>
                      </span>
                    </span>
                    <ChevronDown
                      aria-hidden
                      className="size-4 text-muted transition-transform group-open/inel:rotate-180"
                    />
                  </summary>
                  {blockerSummary.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5 px-1">
                      {blockerSummary.map(([b, n]) => (
                        <span
                          key={b}
                          className="rounded-lg bg-white px-2 py-1 text-[11.5px] text-ink"
                        >
                          <span className="font-semibold text-maroon-600 tabular-nums">
                            {num(n)}
                          </span>{" "}
                          {b}
                        </span>
                      ))}
                    </div>
                  )}
                  <ul className="mt-2 overflow-hidden rounded-2xl bg-white">
                    {result.ineligible.slice(0, 30).map((item) => {
                      const card = liteToCard(data, item.formasi);
                      return (
                        <li
                          key={item.formasi.id}
                          className="border-b border-[#F5F5F7] px-4 py-3 last:border-b-0"
                        >
                          <div className="flex items-baseline justify-between gap-3">
                            <Link
                              href={`/formasi/${item.formasi.id}`}
                              className="min-w-0 truncate text-[13px] font-medium text-ink hover:text-maroon-600"
                            >
                              {card.jabatan}{" "}
                              <span className="font-normal text-muted">
                                ·{" "}
                                {card.instansi.singkatan || card.instansi.nama}
                              </span>
                            </Link>
                            <span className="shrink-0 text-[12px] text-muted tabular-nums">
                              {num(card.jumlah)} kuota
                            </span>
                          </div>
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {item.blockers.map((b) => (
                              <span
                                key={b}
                                className="rounded-md bg-maroon-50 px-1.5 py-0.5 text-[11px] font-medium text-maroon-700"
                              >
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
