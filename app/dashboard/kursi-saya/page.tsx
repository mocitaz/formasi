import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BookmarkCheck,
  CalendarClock,
  Dumbbell,
  FileCheck2,
  MapPin,
  Search,
  Target,
  Users,
} from "lucide-react";
import { DashboardSubpageShell } from "@/components/DashboardSubpageShell";
import { getCurrentUser } from "@/lib/auth/session";
import { getDataset } from "@/lib/data";
import { num } from "@/lib/format";
import { SKD_WINDOW } from "@/lib/jadwal";
import { prettyJabatan } from "@/lib/normalize";
import { getPackageAccess } from "@/lib/tryout/access";
import { listAttemptsForUser } from "@/lib/tryout/attempts";
import { readBankStore } from "@/lib/tryout/bank";
import { buildStudyPlan, type PlanDay } from "@/lib/tryout/plan";
import { getSeatStanding, requiredSample, type SeatStanding } from "@/lib/tryout/seat";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Kursi Saya", robots: { index: false, follow: false } };

const ICON: Record<PlanDay["kind"], typeof Target> = {
  DRILL: Dumbbell,
  TRYOUT: FileCheck2,
  REVIEW: BookmarkCheck,
  DIAGNOSTIK: Target,
};

const fmtDay = (iso: string) =>
  new Date(`${iso}T00:00:00+07:00`).toLocaleDateString("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "Asia/Jakarta",
  });

type ZoneTone = "emerald" | "amber" | "rose" | "neutral";

function kesimpulan(s: SeatStanding, quota: number): { judul: string; isi: string; tone: ZoneTone } {
  if (s.rank === null) {
    return {
      judul: "Belum ada skor",
      isi: "Selesaikan satu simulasi SKD penuh (110 soal, mode ujian) untuk melihat posisimu.",
      tone: "neutral",
    };
  }
  if (s.zone === "BELUM_LOLOS_PG") {
    return {
      judul: "Belum lolos ambang batas",
      isi: "Peringkat baru berarti setelah TWK, TIU, dan TKP melewati ambang batas. Fokus ke topik terlemah di bawah.",
      tone: "rose",
    };
  }
  if (s.zone === null) {
    return {
      judul: "Sampel masih kecil",
      isi: `Baru ${num(s.scored)} peserta yang punya skor. Zona ditampilkan setelah ada ${num(requiredSample(quota))}, supaya jumlah pesaing melebihi kuota.`,
      tone: "neutral",
    };
  }
  if (s.zone === "KURSI") {
    return {
      judul: "Di dalam kuota",
      isi: `Kamu masuk ${num(quota)} besar di antara peserta Portal CPNS yang mengincar formasi ini.`,
      tone: "emerald",
    };
  }
  if (s.zone === "SKB") {
    return {
      judul: "Masuk zona SKB",
      isi: `Kamu masuk 3× kuota (${num(quota * 3)} besar), tetapi belum di dalam kuota.`,
      tone: "amber",
    };
  }
  return {
    judul: "Di luar zona SKB",
    isi:
      s.skbCutoff !== null && s.myScore !== null
        ? `Batas 3× kuota saat ini di skor ${num(s.skbCutoff)}. Skormu ${num(s.myScore)}.`
        : "Kamu belum masuk 3× kuota.",
    tone: "rose",
  };
}

const TONE_BOX: Record<ZoneTone, { wrap: string; dot: string; title: string; body: string }> = {
  emerald: {
    wrap: "border-emerald-200/70 bg-emerald-50/70",
    dot: "bg-emerald-500",
    title: "text-emerald-950",
    body: "text-emerald-900/80",
  },
  amber: {
    wrap: "border-amber-200/80 bg-amber-50/70",
    dot: "bg-amber-500",
    title: "text-amber-950",
    body: "text-amber-900/80",
  },
  rose: {
    wrap: "border-red-200/70 bg-red-50/60",
    dot: "bg-[#DC2626]",
    title: "text-[#7F1D1D]",
    body: "text-[#7F1D1D]/80",
  },
  neutral: {
    wrap: "border-slate-200/70 bg-[#F6F7FA]",
    dot: "bg-slate-400",
    title: "text-[#0F172A]",
    body: "text-[#475569]",
  },
};

export default async function KursiSayaPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/masuk?next=/dashboard/kursi-saya");

  const [ds, bank, attempts, canAccess] = await Promise.all([
    getDataset(),
    readBankStore(),
    listAttemptsForUser(user.email),
    getPackageAccess(user),
  ]);
  const formasi = user.targetFormasiId ? ds.byId.get(user.targetFormasiId) : undefined;
  const publishedPackages = bank.packages.filter((p) => p.status === "PUBLISHED");
  const skd = publishedPackages.filter((p) => p.examType === "SKD");
  const standing = formasi
    ? await getSeatStanding({
        email: user.email,
        formasiId: formasi.id,
        quota: formasi.jumlah,
        fullPackageIds: skd.filter((p) => p.questionIds.length >= 110).map((p) => p.id),
      })
    : null;

  const done = new Set(attempts.map((a) => a.packageId));
  const plan = buildStudyPlan({
    now: new Date(),
    skdStart: SKD_WINDOW.start,
    attempts,
    questions: bank.questions,
    available: skd.filter((p) => !done.has(p.id) && canAccess(p)),
  });
  const hasil = standing && formasi ? kesimpulan(standing, formasi.jumlah) : null;
  const toneStyle = hasil ? TONE_BOX[hasil.tone] : TONE_BOX.neutral;

  return (
    <DashboardSubpageShell
      user={user}
      title="Kursi Saya"
      subtitle="Posisimu di antara peserta Portal CPNS yang mengincar formasi yang sama, dan rencana belajar pekan ini."
      activeNav="kursi-saya"
      packageCount={publishedPackages.length}
      attemptCount={attempts.length}
    >
      {/* Card 1: Posisi Simulasi / Pilih Formasi Target */}
      {formasi && standing && hasil ? (
        <section className="overflow-hidden rounded-[22px] border border-black/[0.04] bg-white shadow-[0_1px_4px_rgba(15,23,42,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F3F7] px-5 py-4 sm:px-6">
            <div>
              <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#0F172A]">Posisi simulasi</h2>
              <p className="mt-0.5 text-[12px] text-[#64748B]">Berdasarkan skor SKD penuh terbaikmu di Portal CPNS</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F5F9] px-3 py-1 text-[12px] font-medium text-[#475569] tabular-nums">
                <Users aria-hidden className="size-3.5 text-[#64748B]" />
                {num(standing.targeting)} peserta menargetkan formasi ini
              </span>
              <Link
                href="/cari"
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-[12px] font-semibold text-[#0F172A] transition-colors hover:border-slate-300 hover:bg-slate-50"
              >
                Ganti target
              </Link>
            </div>
          </div>

          <div className="p-5 sm:p-6">
            <div>
              <Link
                href={`/formasi/${formasi.id}`}
                className="inline-flex items-center gap-1.5 text-[16px] font-semibold tracking-[-0.015em] text-[#0F172A] transition-colors hover:text-[#DC2626] sm:text-[17px]"
              >
                <span>{prettyJabatan(formasi.jabatan.nama)}</span>
                <ArrowRight aria-hidden className="size-4 shrink-0 text-[#94A3B8]" />
              </Link>
              <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[13px] text-[#64748B]">
                <span>{formasi.instansi.nama}</span>
                <span aria-hidden className="text-[#CBD5E1]">·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin aria-hidden className="size-3.5 text-[#94A3B8]" />
                  {formasi.lokasi.nama}
                </span>
              </p>
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ["Peringkatmu", standing.rank ? `${num(standing.rank)} dari ${num(standing.scored)}` : "–"],
                ["Skor terbaik", standing.myScore !== null ? num(standing.myScore) : "–"],
                ["Kuota", num(formasi.jumlah)],
                ["Zona SKB (3× kuota)", num(formasi.jumlah * 3)],
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl bg-[#F6F7FA] px-4 py-3.5">
                  <dt className="text-[11.5px] font-medium text-[#64748B]">{label}</dt>
                  <dd className="mt-1 text-[20px] font-semibold tracking-[-0.02em] text-[#0F172A] tabular-nums">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className={`mt-5 rounded-2xl border px-4 py-3.5 ${toneStyle.wrap}`}>
              <p className={`flex items-center gap-2 text-[13.5px] font-semibold ${toneStyle.title}`}>
                <span aria-hidden className={`size-2 shrink-0 rounded-full ${toneStyle.dot}`} />
                {hasil.judul}
              </p>
              <p className={`mt-1 text-[13px] leading-relaxed ${toneStyle.body}`}>{hasil.isi}</p>
            </div>

            <p className="mt-4 text-[12px] leading-relaxed text-[#64748B]">
              Dihitung dari skor simulasi di Portal CPNS, bukan data resmi BKN. Pelamar yang tidak memakai Portal CPNS tidak terhitung, jadi ini bukan
              peluang lulus.
            </p>
          </div>
        </section>
      ) : (
        <section className="overflow-hidden rounded-[22px] border border-black/[0.04] bg-white shadow-[0_1px_4px_rgba(15,23,42,0.04)]">
          <div className="border-b border-[#F1F3F7] px-5 py-4 sm:px-6">
            <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#0F172A]">Pilih formasi target</h2>
            <p className="mt-0.5 text-[12px] text-[#64748B]">
              Tentukan satu formasi incaran untuk melihat posisi simulasi SKD-mu
            </p>
          </div>
          <div className="flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
            <p className="max-w-xl text-[13.5px] leading-relaxed text-[#475569]">
              {user.targetFormasiId
                ? "Formasi targetmu sudah tidak ada di data SSCASN terbaru. Pilih formasi lain agar peringkat simulasi bisa dihitung kembali."
                : "Buka halaman formasi yang kamu incar, lalu tekan “Jadikan target”. Posisimu dihitung dari skor simulasi SKD penuh."}
            </p>
            <Link
              href="/cari"
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-[#DC2626] px-5 text-[13px] font-semibold text-white shadow-[0_6px_16px_rgba(220,38,38,0.2)] transition-colors hover:bg-[#B91C1C]"
            >
              <Search aria-hidden className="size-4" />
              Cari formasi
            </Link>
          </div>
        </section>
      )}

      {/* Card 2: Rencana 7 Hari */}
      <section className="overflow-hidden rounded-[22px] border border-black/[0.04] bg-white shadow-[0_1px_4px_rgba(15,23,42,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F3F7] px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#0F172A]">Rencana 7 hari</h2>
            {plan.days.length > 0 ? (
              <p className="mt-0.5 text-[12.5px] text-[#64748B]">{plan.phase.goal}</p>
            ) : null}
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F5F9] px-3 py-1 text-[12px] font-medium text-[#475569] tabular-nums">
            <CalendarClock aria-hidden className="size-3.5 text-[#64748B]" />
            {plan.daysLeft > 0 ? `${num(plan.daysLeft)} hari menuju SKD · fase ${plan.phase.name}` : "SKD sudah dimulai"}
          </span>
        </div>

        {plan.days.length > 0 ? (
          <ol className="divide-y divide-[#F1F3F7]">
            {plan.days.map((d, i) => {
              const Icon = ICON[d.kind];
              const isToday = i === 0;
              return (
                <li key={d.date}>
                  <Link
                    href={d.href}
                    className="group flex items-center gap-3.5 px-5 py-3.5 transition-colors hover:bg-[#F8FAFC] sm:gap-4 sm:px-6"
                  >
                    <span
                      className={`w-[76px] shrink-0 text-[12px] tabular-nums sm:w-24 sm:text-[12.5px] ${
                        isToday ? "font-semibold text-[#DC2626]" : "font-medium text-[#64748B]"
                      }`}
                    >
                      {isToday ? "Hari ini" : fmtDay(d.date)}
                    </span>
                    <span
                      className={`inline-flex size-8 shrink-0 items-center justify-center rounded-xl transition-colors ${
                        isToday
                          ? "bg-red-50 text-[#DC2626]"
                          : "bg-[#F3F5F9] text-[#64748B] group-hover:bg-white group-hover:text-[#0F172A]"
                      }`}
                    >
                      <Icon aria-hidden className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-semibold text-[#0F172A] transition-colors group-hover:text-[#DC2626]">
                        {d.title}
                      </span>
                      <span className="block truncate text-[12px] text-[#64748B]">{d.detail}</span>
                    </span>
                    <ArrowRight
                      aria-hidden
                      className="size-4 shrink-0 text-[#CBD5E1] transition-transform group-hover:translate-x-0.5 group-hover:text-[#DC2626]"
                    />
                  </Link>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="p-5 text-[13.5px] text-[#475569] sm:p-6">
            Tahap SKD sudah berjalan. Cek jadwal sesimu di akun SSCASN.
          </p>
        )}
      </section>

      <p className="px-1 pb-4 text-[12px] text-[#64748B]">
        Jadwal SKD mengikuti{" "}
        <Link href="/informasi" className="font-semibold text-[#0F172A] hover:text-[#DC2626] hover:underline">
          timeline resmi
        </Link>
        . Rencana disusun ulang setiap kamu menyelesaikan tryout.
      </p>
    </DashboardSubpageShell>
  );
}
