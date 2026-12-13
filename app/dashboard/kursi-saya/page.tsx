import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, BookmarkCheck, Dumbbell, FileCheck2, Search, Target } from "lucide-react";
import { Panel } from "@/components/Panel";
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

const ICON: Record<PlanDay["kind"], typeof Target> = { DRILL: Dumbbell, TRYOUT: FileCheck2, REVIEW: BookmarkCheck, DIAGNOSTIK: Target };
const fmtDay = (iso: string) =>
  new Date(`${iso}T00:00:00+07:00`).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Jakarta" });

function kesimpulan(s: SeatStanding, quota: number): { judul: string; isi: string } {
  if (s.rank === null) {
    return { judul: "Belum ada skor", isi: "Selesaikan satu simulasi SKD penuh (110 soal, mode ujian) untuk melihat posisimu." };
  }
  if (s.zone === "BELUM_LOLOS_PG") {
    return { judul: "Belum lolos ambang batas", isi: "Peringkat baru berarti setelah TWK, TIU, dan TKP melewati ambang batas. Fokus ke topik terlemah di bawah." };
  }
  if (s.zone === null) {
    return { judul: "Sampel masih kecil", isi: `Baru ${num(s.scored)} peserta yang punya skor. Zona ditampilkan setelah ada ${num(requiredSample(quota))}, supaya jumlah pesaing melebihi kuota.` };
  }
  if (s.zone === "KURSI") return { judul: "Di dalam kuota", isi: `Kamu masuk ${num(quota)} besar di antara peserta Portal CPNS yang mengincar formasi ini.` };
  if (s.zone === "SKB") return { judul: "Masuk zona SKB", isi: `Kamu masuk 3× kuota (${num(quota * 3)} besar), tetapi belum di dalam kuota.` };
  return {
    judul: "Di luar zona SKB",
    isi: s.skbCutoff !== null && s.myScore !== null ? `Batas 3× kuota saat ini di skor ${num(s.skbCutoff)}. Skormu ${num(s.myScore)}.` : "Kamu belum masuk 3× kuota.",
  };
}

export default async function KursiSayaPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/masuk?next=/dashboard/kursi-saya");

  const [ds, bank, attempts, canAccess] = await Promise.all([getDataset(), readBankStore(), listAttemptsForUser(user.email), getPackageAccess(user)]);
  const formasi = user.targetFormasiId ? ds.byId.get(user.targetFormasiId) : undefined;
  const skd = bank.packages.filter((p) => p.examType === "SKD" && p.status === "PUBLISHED");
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

  return (
    <main className="min-h-dvh bg-white">
      <div className="container-page max-w-5xl space-y-6 pb-20 pt-6">
        <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted hover:text-ink">
          <ArrowLeft aria-hidden className="size-4" /> Dashboard
        </Link>
        <header>
          <h1 className="text-[28px] font-semibold tracking-[-0.035em] text-ink sm:text-[36px]">Kursi Saya</h1>
          <p className="mt-1.5 max-w-2xl text-[14px] leading-relaxed text-muted">
            Posisimu di antara peserta Portal CPNS yang mengincar formasi yang sama, dan apa yang perlu dikerjakan pekan ini.
          </p>
        </header>

        {formasi && standing && hasil ? (
          <Panel title="Posisi simulasi" aside={`${num(standing.targeting)} peserta menargetkan formasi ini`}>
            <div className="p-5 sm:p-6">
              <Link href={`/formasi/${formasi.id}`} className="text-[15px] font-semibold text-ink hover:text-[#DC2626]">
                {prettyJabatan(formasi.jabatan.nama)}
              </Link>
              <p className="mt-0.5 text-[13px] text-muted">
                {formasi.instansi.nama} · {formasi.lokasi.nama}
              </p>
              <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
                {[
                  ["Peringkatmu", standing.rank ? `${num(standing.rank)} dari ${num(standing.scored)}` : "–"],
                  ["Skor terbaik", standing.myScore !== null ? num(standing.myScore) : "–"],
                  ["Kuota", num(formasi.jumlah)],
                  ["Zona SKB (3× kuota)", num(formasi.jumlah * 3)],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-[12px] text-muted">{label}</dt>
                    <dd className="mt-1 text-[20px] font-semibold tracking-[-0.02em] text-ink tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-5 rounded-2xl bg-[#F5F5F7] px-4 py-3.5">
                <p className="text-[14px] font-semibold text-ink">{hasil.judul}</p>
                <p className="mt-0.5 text-[13px] leading-relaxed text-ink/70">{hasil.isi}</p>
              </div>
              <p className="mt-4 text-[12px] leading-relaxed text-muted">
                Dihitung dari skor simulasi di Portal CPNS, bukan data resmi BKN. Pelamar yang tidak memakai Portal CPNS tidak terhitung, jadi ini bukan
                peluang lulus. <Link href="/cari" className="font-medium text-[#DC2626] hover:underline">Ganti target</Link>
              </p>
            </div>
          </Panel>
        ) : (
          <Panel title="Pilih formasi target">
            <div className="p-5 sm:p-6">
              <p className="max-w-xl text-[14px] leading-relaxed text-ink/75">
                {user.targetFormasiId
                  ? "Formasi targetmu sudah tidak ada di data SSCASN terbaru. Pilih formasi lain."
                  : "Buka halaman formasi yang kamu incar, lalu tekan “Jadikan target”. Posisimu dihitung dari skor simulasi SKD penuh."}
              </p>
              <Link href="/cari" className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-[#DC2626] px-4 text-[13px] font-semibold text-white hover:bg-[#B91C1C]">
                <Search aria-hidden className="size-4" /> Cari formasi
              </Link>
            </div>
          </Panel>
        )}

        <Panel title="Rencana 7 hari" aside={plan.daysLeft > 0 ? `${num(plan.daysLeft)} hari menuju SKD · fase ${plan.phase.name}` : "SKD sudah dimulai"}>
          {plan.days.length > 0 ? (
            <>
              <p className="border-b border-[#F0F0F3] px-5 py-3.5 text-[13px] text-ink/70">{plan.phase.goal}</p>
              <ol>
                {plan.days.map((d, i) => {
                  const Icon = ICON[d.kind];
                  return (
                    <li key={d.date} className="border-b border-[#F5F5F7] last:border-b-0">
                      <Link href={d.href} className="group flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-[#FAFAFB]">
                        <span className={`w-20 shrink-0 text-[12.5px] tabular-nums ${i === 0 ? "font-semibold text-[#DC2626]" : "text-muted"}`}>
                          {i === 0 ? "Hari ini" : fmtDay(d.date)}
                        </span>
                        <Icon aria-hidden className="size-4 shrink-0 text-muted" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-[13.5px] font-medium text-ink group-hover:text-[#DC2626]">{d.title}</span>
                          <span className="block text-[12px] text-muted">{d.detail}</span>
                        </span>
                        <ArrowRight aria-hidden className="size-4 shrink-0 text-[#C7C7CC]" />
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </>
          ) : (
            <p className="p-5 text-[13.5px] text-ink/75">Tahap SKD sudah berjalan. Cek jadwal sesimu di akun SSCASN.</p>
          )}
        </Panel>
        <p className="text-[12px] text-muted">
          Jadwal SKD mengikuti <Link href="/informasi" className="font-medium text-ink hover:underline">timeline resmi</Link>. Rencana disusun ulang setiap kamu menyelesaikan tryout.
        </p>
      </div>
    </main>
  );
}
