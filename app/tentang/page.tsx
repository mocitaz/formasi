import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Facts } from "@/components/Facts";
import { PlainHeader } from "@/components/PlainHeader";
import { INSTANSI_EDARAN_LIST } from "@/data/timeline-cpns-2026";
import { getDataset, getMeta } from "@/lib/data";
import { num } from "@/lib/format";
import { CONTACT_URL, SSCASN_URL } from "@/lib/site";
import { readBankStore } from "@/lib/tryout/bank";
import { publicPackages } from "@/lib/tryout/taxonomy";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Tentang Portal CPNS — Platform Belajar & Data Formasi CPNS 2026",
  description:
    "Mengenal Portal CPNS (portalcpns.com): platform independen untuk pencarian formasi, rangkuman 23 edaran instansi, statistik pelamar, dan simulasi CAT SKD & SKB 2026.",
  alternates: { canonical: "/tentang" },
};

const LAYANAN = [
  { href: "/cari", title: "Pencarian formasi", desc: "Prodi dicocokkan persis seperti di ijazah, jadi S-1 Informatika dan S-1 Teknik Informatika tidak tertukar." },
  { href: "/informasi", title: "Jadwal dan surat edaran", desc: "Tahapan seleksi BKN, rangkuman syarat tiap instansi, dan PDF pengumuman resminya." },
  { href: "/tryout", title: "Tryout SKD dan SKB", desc: "Simulasi CAT 110 soal dalam 100 menit, lengkap dengan pembahasan, rapor, dan sertifikat." },
  { href: "/statistik", title: "Statistik pelamar", desc: "Jumlah pelamar dan tingkat persaingan tiap instansi sebagai bahan memilih formasi." },
];

const METODE = [
  "Daftar formasi disinkronkan berkala dari publikasi SSCASN BKN.",
  "Nama prodi dipisah satu per satu sesuai kualifikasi di SSCASN.",
  "Formasi untuk semua jurusan tetap muncul saat kamu mencari prodi di jenjang yang sama.",
  "Logo instansi hanya dipakai sebagai penanda, tanpa diubah.",
];

export default async function TentangPage() {
  const meta = await getMeta();
  const [bank, formasi] = await Promise.all([readBankStore(), meta?.rows ?? getDataset(meta).then((d) => d.list.length)]);
  const paket = publicPackages(bank);
  const soal = new Set(paket.flatMap((p) => p.questionIds)).size;

  return (
    <div className="bg-white">
      <div className="container-page pt-6 pb-16 sm:pt-10">
        <PlainHeader
          crumb="Tentang"
          title="Tentang Portal CPNS"
          desc="Portal CPNS membantu pelamar CPNS 2026 memilih formasi dari data yang jelas dan berlatih ujian CAT di satu tempat."
        />

        <div className="mt-8 border-y border-slate-200 py-6 sm:mt-10">
          <Facts items={[
            { label: "Data formasi", value: num(formasi) },
            { label: "Surat edaran", value: `${INSTANSI_EDARAN_LIST.length} instansi` },
            { label: "Paket tryout", value: num(paket.length) },
            { label: "Soal latihan", value: num(soal) },
          ]} />
        </div>

        <section className="mt-12">
          <h2 className="text-[17px] font-semibold tracking-tight text-ink">Yang bisa kamu lakukan</h2>
          <ul className="mt-2 grid gap-x-16 md:grid-cols-2">
            {LAYANAN.map((l) => (
              <li key={l.href} className="border-b border-slate-100">
                <Link href={l.href} className="group flex items-start justify-between gap-6 py-6">
                  <span>
                    <span className="block text-[15px] font-semibold tracking-tight text-ink transition-colors group-hover:text-maroon-700">{l.title}</span>
                    <span className="mt-1.5 block text-[13.5px] leading-relaxed text-slate-500">{l.desc}</span>
                  </span>
                  <ArrowRight aria-hidden className="mt-1 size-4 shrink-0 text-slate-300 transition-colors group-hover:text-maroon-700" />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-12 grid gap-x-16 gap-y-12 md:grid-cols-2">
          <section>
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">Cara kami mengolah data</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-[14px] leading-relaxed text-slate-600 marker:text-slate-300">
              {METODE.map((m) => <li key={m} className="pl-1">{m}</li>)}
            </ul>
          </section>

          <section>
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">Independen</h2>
            <p className="mt-3 text-[14px] leading-relaxed text-slate-600">
              Portal CPNS bukan situs resmi BKN atau instansi pemerintah. Pendaftaran CPNS hanya lewat{" "}
              <a href={SSCASN_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-maroon-700 hover:underline">sscasn.bkn.go.id</a>.
            </p>
            <p className="mt-3 text-[14px] leading-relaxed text-slate-600">Menemukan data yang keliru atau ingin meminta koreksi? Beri tahu kami.</p>
            <a href={CONTACT_URL ?? "mailto:halo@portalcpns.com"}
              className="mt-5 inline-flex h-11 items-center rounded-full bg-maroon-600 px-6 text-sm font-medium text-white transition-colors hover:bg-maroon-700">
              Hubungi kami
            </a>
          </section>
        </div>
      </div>
    </div>
  );
}
