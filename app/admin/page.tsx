import type { Metadata } from "next";
import Link from "next/link";
import { Lock } from "lucide-react";
import { AdminPanelClient } from "@/components/AdminPanelClient";
import { getVisitorAnalyticsSummary } from "@/lib/analytics/store";
import { checkAdminAccess } from "@/lib/auth/admin";
import { listManagedUsers } from "@/lib/auth/admin-users";
import { detectQuestionQualityFlags } from "@/lib/tryout/analytics";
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
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F3F5F9] px-4 py-16">
        <div className="w-full max-w-md rounded-[24px] border border-slate-200/80 bg-white p-8 text-center shadow-xs">
          <span className="mx-auto inline-flex size-12 items-center justify-center rounded-2xl bg-red-50 text-[#DC2626]">
            <Lock aria-hidden className="size-5" />
          </span>
          <h1 className="mt-4 text-[20px] font-semibold text-ink">Akses Admin Diperlukan</h1>
          <p className="mt-1.5 text-[13.5px] text-muted">
            Halaman ini khusus akun dengan peran ADMIN atau EDITOR.
          </p>
          <div className="mt-5 flex items-center justify-center gap-2">
            <Link
              href="/masuk?next=%2Fadmin"
              className="inline-flex h-10 items-center rounded-xl bg-ink px-5 text-[13.5px] font-semibold text-white hover:bg-ink/85"
            >
              Masuk Akun
            </Link>
            <Link
              href="/"
              className="inline-flex h-10 items-center rounded-xl border border-slate-200 bg-white px-4 text-[13.5px] font-semibold text-ink hover:bg-slate-50"
            >
              Beranda
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const [store, runtime, visitorAnalytics] = await Promise.all([
    readBankStore(),
    readRuntimeStore(),
    getVisitorAnalyticsSummary(14),
  ]);
  const qualityFlags = detectQuestionQualityFlags(store.questions, runtime.attempts, runtime.reports);
  const safeUsers = await listManagedUsers(runtime.attempts);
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
      initialPaymentMethods={store.paymentMethods}
      initialUsers={safeUsers}
      initialOrders={runtime.orders}
      initialAttempts={runtime.attempts}
      initialReportsCount={runtime.reports.filter((r) => !r.resolved).length}
      initialVouchers={runtime.vouchers}
      initialAnnouncement={runtime.announcement}
      initialAuditLogs={runtime.auditLogs}
      initialReports={runtime.reports}
      qualityFlags={qualityFlags}
    />
  );
}
