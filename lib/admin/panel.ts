import { listAnnouncements, voucherUsage } from "@/lib/tryout/growth";
import { baseProduct } from "@/lib/tryout/promo";
import { queryAudit } from "@/lib/admin/audit";
import { twinKey } from "@/lib/admin/similar";
import type { TabId } from "@/components/admin/tabs";
import { getVisitorAnalyticsSummary } from "@/lib/analytics/store";
import { activePaymentProvider, fetchBorderPayMethods, getCuratedPaymentOptions, isBorderPayLiveKey } from "@/lib/payment/adapter";
import { readBankStore } from "@/lib/tryout/bank";
import { listProposals } from "@/lib/tryout/content";
import { hideReporter } from "@/lib/tryout/roles";
import { readRuntimeStore } from "@/lib/tryout/runtime";
import { itemSummary } from "./analysis";
import { overview } from "./overview";
import { withoutTables } from "@/lib/tryout/table";

export async function panelData(tab: TabId, admin: boolean) {
  switch (tab) {
    case "overview": return { summary: await overview(admin) };
    case "review": {
      const [{ questions, packages }, proposals] = await Promise.all([readBankStore(), listProposals()]);
      const ids = new Set(proposals.map(p => p.targetId));
      const queue = questions.filter(q => q.status === "REVIEW" || (q.status === "DRAFT" && q.reviewNote) || ids.has(q.id));
      const totals = {
        draft: questions.filter(q => q.status === "DRAFT").length,
        published: questions.filter(q => q.status === "PUBLISHED").length,
      };
      // Keputusan terakhir diambil dari riwayat tindakan, yang khusus Admin
      const history = admin
        ? (await Promise.all(["APPROVE_QUESTION", "RETURN_QUESTION"].map(action => queryAudit({ q: "", action, from: "", to: "" }, 5))))
            .flatMap(r => r.logs).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5)
        : [];
      return { review: { questions: queue, proposals, packages, totals, history } };
    }
    case "packages": {
      const { questions, packages, lockedQuestionIds } = await readBankStore();
      // `twin` menandai soal kembar, tanpa mengirim opsi dan kuncinya
      const groups = new Map<string, number>();
      const items = questions.map((q) => {
        const key = twinKey(q);
        if (!groups.has(key)) groups.set(key, groups.size);
        const { id, category, difficulty, subTopic, status, practice, stem } = q;
        return { id, category, difficulty, subTopic, status, practice, stem: withoutTables(stem).slice(0, 180), twin: groups.get(key)! };
      });
      return { catalog: { items, packages, lockedQuestionIds } };
    }
    case "quality": {
      const { reports } = await readRuntimeStore({ only: ["reports"] });
      const ids = new Set(reports.map(r => r.questionId));
      const questions = (await readBankStore()).questions.filter(q => ids.has(q.id))
        .map(({ id, category, subTopic, stem }) => ({ id, category, subTopic, stem }));
      return { quality: { reports: admin ? reports : hideReporter(reports), questions } };
    }
    case "analysis": {
      const analysis = await itemSummary();
      const ids = new Set(analysis.items.map(i => i.questionId));
      const items = (await readBankStore()).questions.filter(q => ids.has(q.id))
        .map(({ id, category, subTopic, stem }) => ({ id, category, subTopic, stem: stem.slice(0, 240) }));
      return { analysis, items };
    }
  }
  if (!admin) return {};
  switch (tab) {
    case "analytics": return { analytics: await getVisitorAnalyticsSummary(14) };
    case "promo": {
      const [{ vouchers }, announcements, usage] = await Promise.all([
        readRuntimeStore({ only: ["vouchers"] }), listAnnouncements(), voucherUsage(),
      ]);
      return { promo: { vouchers, announcements, usage } };
    }
    case "pricing": {
      const provider = activePaymentProvider();
      const { products, paymentMethods } = await readBankStore();
      const gateway = provider === "borderpay" ? await fetchBorderPayMethods() : getCuratedPaymentOptions();
      const overrides = new Map(paymentMethods.map(m => [m.code, m.enabled]));
      const methods = gateway.map(m => ({
        code: m.code, label: m.label, group: m.group,
        gatewayEnabled: m.gatewayEnabled ?? m.enabled, adminEnabled: overrides.get(m.code) ?? true,
      }));
      return { pricing: { products: products.map(baseProduct), methods, provider, live: isBorderPayLiveKey() } };
    }
    default: return {};
  }
}
