import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/ui";
import { CONTACT_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Tentang Portal CPNS & permintaan koreksi",
  description: "Portal CPNS (portalcpns.com) adalah platform belajar independen yang merapikan data publik formasi CASN agar mudah dicari.",
  alternates: { canonical: "/tentang" },
};

export default function TentangPage() {
  return (
    <div className="container-page max-w-3xl py-6">
      <Breadcrumbs items={[{ label: "Tentang" }]} />
      <h1 className="mt-4 text-2xl font-semibold tracking-[-0.02em]">Tentang Portal CPNS</h1>
      <div className="mt-4 space-y-4 text-base leading-relaxed text-ink">
        <p>
          Portal CPNS (portalcpns.com) adalah situs independen, <strong>bukan milik BKN</strong> atau instansi pemerintah mana pun. Kami menyalin data publik daftar formasi
          dari{" "}
          <a href="https://sscasn.bkn.go.id/daftar-formasi/" className="text-primary underline underline-offset-2" rel="noopener">
            SSCASN BKN
          </a>{" "}
          satu kali per jam, lalu memecah daftar jurusan per formasi agar bisa dicari langsung.
        </p>
        <p>
          Kami tidak menerima pendaftaran, tidak memungut biaya, dan tidak menyimpan data pribadi pelamar. Pendaftaran resmi hanya di{" "}
          <a href="https://sscasn.bkn.go.id/" className="font-medium text-primary underline underline-offset-2" rel="noopener">
            sscasn.bkn.go.id
          </a>
          . Selalu cocokkan informasi dengan pengumuman resmi instansi.
        </p>
        <h2 className="pt-4 text-xl font-semibold">Cara kami mengolah data</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
          <li>Kualifikasi pendidikan dipecah dengan pemisah &ldquo; | &rdquo; sehingga nama seperti &ldquo;SLTA/SMA SEDERAJAT&rdquo; tetap utuh.</li>
          <li>Ejaan prodi yang berbeda (mis. &ldquo;S-1 HUKUM&rdquo; dan &ldquo;S-1 ILMU HUKUM&rdquo;) disatukan; teks asli SSCASN tetap ditampilkan.</li>
          <li>Formasi &ldquo;SEMUA JURUSAN&rdquo; selalu ikut tampil saat mencari prodi di jenjang yang sama.</li>
          <li>Logo instansi dipakai hanya sebagai identifikasi dan tidak dimodifikasi.</li>
        </ul>
        <h2 className="pt-4 text-xl font-semibold">Koreksi & penurunan konten</h2>
        <p className="text-sm text-muted">
          Instansi atau pihak yang ingin mengajukan koreksi atau penurunan konten dapat menghubungi kami
          {CONTACT_URL ? (
            <>
              {" "}
              melalui{" "}
              <a href={CONTACT_URL} className="text-primary underline underline-offset-2">
                tautan ini
              </a>
              .
            </>
          ) : (
            " melalui kontak pengelola situs."
          )}
        </p>
      </div>
    </div>
  );
}
