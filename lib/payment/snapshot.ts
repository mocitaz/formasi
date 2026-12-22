import type { AdminProduct } from "../tryout/bank";
import type { UpgradePricing } from "../tryout/upgrade";
import type { PaymentProviderName } from "./adapter";

/** Syarat yang disepakati saat checkout. Biaya gateway terpisah di paymentData.customerPays. */
export type OrderSnapshot = {
  version: 1;
  buyerId: string | null;
  provider: PaymentProviderName | "voucher_free";
  testMode?: boolean;
  product: AdminProduct;
  pricing: UpgradePricing;
  voucherCode: string | null;
  voucherDiscountIdr: number;
  amountIdr: number;
};

export type PaymentIssue = "BUYER_MISSING" | "AMOUNT_MISMATCH" | "REFERENCE_MISMATCH" | "UNCONFIRMED";
