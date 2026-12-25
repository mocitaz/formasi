import type { Metadata } from "next";

export const metadata: Metadata = { title: "Berhenti menerima email", robots: { index: false, follow: false } };

// Perlu ditekan: pemindai email sering membuka tautan sendiri, jadi membuka halaman saja tidak mengubah apa pun
export default async function Page({ searchParams }: { searchParams: Promise<{ t?: string; hasil?: string }> }) {
  const { t, hasil } = await searchParams;
  return (
    <div className="container-page flex min-h-[50vh] flex-col items-center justify-center text-center">
      <h1 className="text-xl font-semibold text-ink">
        {hasil === "ok" ? "Kamu sudah berhenti berlangganan" : hasil === "gagal" || !t ? "Tautan tidak dikenali" : "Berhenti menerima email ajakan?"}
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-500">
        Email akun seperti kode masuk dan bukti pembayaran tetap dikirim.
      </p>
      {t && !hasil && (
        <form method="post" action="/api/email/berhenti" className="mt-5">
          <input type="hidden" name="t" value={t} />
          <button type="submit" className="min-h-11 rounded-full bg-maroon-600 px-5 text-sm font-semibold text-white">Ya, berhenti</button>
        </form>
      )}
    </div>
  );
}
