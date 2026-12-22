import { after } from "next/server";
import { itemSummary } from "@/lib/admin/analysis";
import type { Metadata } from "next";
import { AdminPanel } from "@/components/admin/AdminPanel";
import { ErrorStateView } from "@/components/ErrorStateView";
import { checkAdminAccess } from "@/lib/auth/admin";
import { panelData } from "@/lib/admin/panel";
import { resolveTab } from "@/components/admin/tabs";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const access = await checkAdminAccess();
  if (!access.ok) {
    if (access.reason === "unauthenticated") {
      return (
        <ErrorStateView
          standalone
          imageSrc="/images/errors/error-401.png"
          imageAlt="Ilustrasi 401 — Autentikasi diperlukan"
          title="Masuk dulu untuk mengakses halaman ini."
          description="Sesi Anda belum aktif. Silakan masuk dengan akun yang berwenang untuk melanjutkan."
          actions={[
            { label: "Masuk Akun", href: "/masuk?next=%2Fadmin", variant: "primary" },
            { label: "Kembali ke Beranda", href: "/", variant: "secondary" },
          ]}
        />
      );
    }

    return (
      <ErrorStateView
        standalone
        imageSrc="/images/errors/error-403.png"
        imageAlt="Ilustrasi 403 — Akses halaman dibatasi"
        title="Akses halaman ini dibatasi."
        description="Akun Anda tidak memiliki izin untuk membuka halaman ini. Kembali ke dashboard belajar untuk melanjutkan persiapan."
        actions={[
          { label: "Kembali ke Dashboard", href: "/dashboard", variant: "primary" },
          { label: "Ke Beranda", href: "/", variant: "secondary" },
        ]}
      />
    );
  }

  const admin = access.user.role === "ADMIN";
  const tab = resolveTab((await searchParams).tab ?? null, admin);
  const { id, name, email, avatarUrl, role } = access.user;
  const data = await panelData(tab, admin);
  // Hitung setelah respons terkirim, tanpa cron atau pekerjaan saat panel tidak dipakai.
  if (access.mode === "db" && data.summary?.business?.attempts.length && data.summary.flagCount === undefined) {
    after(async () => {
      try { await itemSummary(); }
      catch { console.warn("[admin] Analisis soal akan dicoba lagi saat diminta."); }
    });
  }
  return (
    <AdminPanel key={tab} tab={tab} mode={access.mode} currentUser={{ id, name, email, avatarUrl, role }} data={data} />
  );
}
