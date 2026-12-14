import type { Metadata } from "next";
import { AdminPanel } from "@/components/admin/AdminPanel";
import { ErrorStateView } from "@/components/ErrorStateView";
import { getVisitorAnalyticsSummary } from "@/lib/analytics/store";
import { checkAdminAccess } from "@/lib/auth/admin";
import { listManagedUsers } from "@/lib/auth/admin-users";
import {
  activePaymentProvider,
  fetchBorderPayMethods,
  getCuratedPaymentOptions,
  isBorderPayLiveKey,
} from "@/lib/payment/adapter";
import { readBankStore } from "@/lib/tryout/bank";
import { listProposals } from "@/lib/tryout/content";
import { analyzeItems } from "@/lib/tryout/item-analysis";
import { getOrderTotals } from "@/lib/tryout/orders";
import { hideReporter } from "@/lib/tryout/roles";
import { readRuntimeStore } from "@/lib/tryout/runtime";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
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

  // Editor hanya mengelola isi soal: data peserta, penjualan, harga, dan pengunjung tidak ikut dikirim ke browsernya
  const isAdmin = access.user.role === "ADMIN";
  const [store, runtime, visitorAnalytics, gatewayMethods] = await Promise.all([
    readBankStore(),
    readRuntimeStore(),
    isAdmin ? getVisitorAnalyticsSummary(14) : null,
    isAdmin && activePaymentProvider() === "borderpay" ? fetchBorderPayMethods() : Promise.resolve(getCuratedPaymentOptions()),
  ]);
  const provider = activePaymentProvider();
  const overrides = new Map(store.paymentMethods.map((m) => [m.code, m.enabled]));
  const gatewayPaymentMethods = gatewayMethods.map((m) => ({
    code: m.code,
    label: m.label,
    group: m.group,
    gatewayEnabled: m.gatewayEnabled ?? m.enabled,
    adminEnabled: overrides.has(m.code) ? Boolean(overrides.get(m.code)) : true,
  }));
  const [users, proposals, orderTotals] = await Promise.all([isAdmin ? listManagedUsers() : [], listProposals(), isAdmin ? getOrderTotals() : null]);
  return (
    <AdminPanel
      mode={access.mode}
      currentUser={{
        id: access.user.id,
        role: access.user.role,
        name: access.user.name,
        email: access.user.email,
        avatarUrl: access.user.avatarUrl,
      }}
      initialAnalytics={visitorAnalytics}
      initialQuestions={store.questions}
      initialPackages={store.packages}
      initialLockedIds={store.lockedQuestionIds ?? []}
      initialProposals={proposals}
      initialAnalysis={analyzeItems(store.questions, runtime.attempts)}
      initialProducts={isAdmin ? store.products : []}
      gatewayPaymentMethods={isAdmin ? gatewayPaymentMethods : []}
      paymentProvider={provider}
      paymentLiveMode={isBorderPayLiveKey()}
      initialUsers={users}
      initialOrders={isAdmin ? runtime.orders : []}
      initialOrderTotals={orderTotals}
      initialAttempts={isAdmin ? runtime.attempts.slice(0, 6).map((a) => ({ ...a, answers: {} })) : []}
      initialVouchers={isAdmin ? runtime.vouchers : []}
      initialAnnouncement={isAdmin ? runtime.announcement : null}
      initialAuditLogs={isAdmin ? runtime.auditLogs : []}
      initialReports={isAdmin ? runtime.reports : hideReporter(runtime.reports)}
    />
  );
}
