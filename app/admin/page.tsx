import type { Metadata } from "next";
import { AdminPanelClient } from "@/components/AdminPanelClient";
import { ErrorStateView } from "@/components/ErrorStateView";
import { getVisitorAnalyticsSummary } from "@/lib/analytics/store";
import { checkAdminAccess } from "@/lib/auth/admin";
import { listManagedUsers } from "@/lib/auth/admin-users";
import { detectQuestionQualityFlags } from "@/lib/tryout/analytics";
import {
  activePaymentProvider,
  fetchBorderPayMethods,
  getCuratedPaymentOptions,
  isBorderPayLiveKey,
} from "@/lib/payment/adapter";
import { readBankStore } from "@/lib/tryout/bank";
import { readRuntimeStore } from "@/lib/tryout/runtime";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Console — Portal CPNS",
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

  const [store, runtime, visitorAnalytics, gatewayMethods] = await Promise.all([
    readBankStore(),
    readRuntimeStore(),
    getVisitorAnalyticsSummary(14),
    activePaymentProvider() === "borderpay" ? fetchBorderPayMethods() : Promise.resolve(getCuratedPaymentOptions()),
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
  const qualityFlags = detectQuestionQualityFlags(store.questions, runtime.attempts, runtime.reports);
  // EDITOR hanya mengelola bank soal: data peserta, order, dan voucher tidak ikut dikirim ke browser
  const isAdmin = access.user.role === "ADMIN";
  const safeUsers = isAdmin ? await listManagedUsers() : [];
  return (
    <AdminPanelClient
      mode={access.mode}
      currentUserRole={access.user.role}
      currentUserId={access.user.id}
      currentUser={{
        name: access.user.name,
        email: access.user.email,
        avatarUrl: access.user.avatarUrl,
      }}
      initialAnalytics={visitorAnalytics}
      initialQuestions={store.questions}
      initialPackages={store.packages}
      initialProducts={store.products}
      gatewayPaymentMethods={gatewayPaymentMethods}
      paymentProvider={provider}
      paymentLiveMode={isBorderPayLiveKey()}
      initialUsers={safeUsers}
      initialOrders={isAdmin ? runtime.orders : []}
      initialAttempts={runtime.attempts.map((a) => ({ ...a, answers: {}, userEmail: isAdmin ? a.userEmail : "" }))}
      initialReportsCount={runtime.reports.filter((r) => !r.resolved).length}
      initialVouchers={isAdmin ? runtime.vouchers : []}
      initialAnnouncement={runtime.announcement}
      initialAuditLogs={isAdmin ? runtime.auditLogs : []}
      initialReports={runtime.reports}
      qualityFlags={qualityFlags}
    />
  );
}
