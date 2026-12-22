import type { TabId } from "@/components/admin/tabs";
import { getVisitorAnalyticsSummary } from "@/lib/analytics/store";
import { activePaymentProvider, fetchBorderPayMethods, getCuratedPaymentOptions, isBorderPayLiveKey } from "@/lib/payment/adapter";
import { readBankStore } from "@/lib/tryout/bank";
import { listProposals } from "@/lib/tryout/content";
import { hideReporter } from "@/lib/tryout/roles";
import { readRuntimeStore } from "@/lib/tryout/runtime";
import { itemSummary } from "./analysis";
import { overview } from "./overview";

export async function panelData(tab: TabId, admin: boolean) {
  switch (tab) {
    case "overview": return { summary: await overview(admin) };
    case "review": {
      const [{ questions, packages }, proposals] = await Promise.all([readBankStore(), listProposals()]);
      const ids = new Set(proposals.map(p => p.targetId));
      const queue = questions.filter(q => q.status === "REVIEW" || (q.status === "DRAFT" && q.reviewNote) || ids.has(q.id));
      return { review: { questions: queue, proposals, packages } };
    }
    case "packages": {
      const { questions, packages, lockedQuestionIds } = await readBankStore();
      const items = questions.map(({ id, category, difficulty, subTopic, status, practice, stem }) =>
        ({ id, category, difficulty, subTopic, status, practice, stem: stem.slice(0, 180) }));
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
    case "audit": return { auditLogs: (await readRuntimeStore({ only: ["auditLogs"] })).auditLogs };
    case "promo": {
      const { vouchers, announcement } = await readRuntimeStore({ only: ["vouchers", "announcement"] });
      return { promo: { vouchers, announcement } };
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
      return { pricing: { products, methods, provider, live: isBorderPayLiveKey() } };
    }
    default: return {};
  }
}
