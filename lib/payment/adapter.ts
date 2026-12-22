import crypto from "node:crypto";

export type PaymentProviderName = "sandbox" | "borderpay" | "midtrans" | "xendit";

export type CreateInvoiceInput = {
  orderCode: string;
  amountIdr: number;
  customerName: string;
  customerEmail: string;
  productName: string;
};

export type InvoiceResult = {
  provider: PaymentProviderName;
  providerRef: string;
  paymentUrl: string | null;
};

export type CheckoutPaymentOption = {
  code: string;
  label: string;
  group: "qris" | "va" | "ewallet";
  enabled: boolean;
  gatewayEnabled?: boolean;
  requiresPhone?: boolean;
};

export type BorderPayPaymentResult = {
  referenceId: string;
  status: string;
  amount: number;
  customerPays: number;
  fee: number;
  feeBorneBy: string | null;
  payUrl: string | null;
  qrString: string | null;
  vaNumber: string | null;
  vaBank: string | null;
  checkoutUrl: string | null;
  expiresAt: string | null;
};

export type BorderPayStatusResult = {
  referenceId: string;
  status: "pending" | "paid" | "expired" | "failed" | string;
  amount: number;
  paidAt: string | null;
  method: string | null;
};

const BORDERPAY_BASE_URL = "https://borderpay.id/api/v1";

type BorderPayMethodsRaw = {
  qris?: { enabled?: boolean };
  va?: {
    enabled?: boolean;
    banks?: { code: string; name: string; enabled: boolean }[];
  };
  ewallet?: {
    enabled?: boolean;
    wallets?: { code: string; name: string; enabled: boolean }[];
  };
};

let methodsCache: { options: CheckoutPaymentOption[]; expiresAt: number } | null = null;
const METHODS_CACHE_TTL_MS = 120_000;

export function activePaymentProvider(): PaymentProviderName {
  const raw = (process.env.PAYMENT_PROVIDER ?? "").trim().toLowerCase();
  if (raw === "borderpay" || raw === "midtrans" || raw === "xendit" || raw === "sandbox") {
    return raw;
  }
  if (process.env.BORDERPAY_API_KEY?.trim()) {
    return "borderpay";
  }
  return "sandbox";
}

/**
 * Mode sandbox membolehkan peserta menandai ordernya sendiri lunas. Di server production ini dimatikan,
 * kecuali sengaja dibuka lewat ALLOW_SANDBOX_PAYMENTS=1 (mis. server staging).
 */
export function isSandboxSelfPayAllowed(): boolean {
  if (activePaymentProvider() !== "sandbox") return false;
  return process.env.NODE_ENV !== "production" || process.env.ALLOW_SANDBOX_PAYMENTS === "1";
}

export function isBorderPayLiveKey(): boolean {
  return Boolean(process.env.BORDERPAY_API_KEY?.trim().startsWith("bp_live_"));
}

function getBorderPayApiKey(): string {
  const key = process.env.BORDERPAY_API_KEY?.trim();
  if (!key) {
    throw new Error("BORDERPAY_API_KEY belum diatur di environment.");
  }
  return key;
}

export function parseBorderPayMethodCode(code: string): {
  method: "qris" | "va" | "ewallet";
  bankCode?: string;
} {
  const upper = code.trim().toUpperCase();
  if (upper === "QRIS") {
    return { method: "qris" };
  }
  if (upper.startsWith("VA_")) {
    return { method: "va", bankCode: upper.slice(3) };
  }
  if (upper.startsWith("EWALLET_")) {
    return { method: "ewallet", bankCode: upper.slice(8) };
  }
  // Kompatibilitas dengan kode metode lama
  if (upper === "EWALLET" || upper === "DANA" || upper === "SHOPEE" || upper === "OVO") {
    return { method: "ewallet", bankCode: upper === "EWALLET" ? "DANA" : upper };
  }
  if (upper.startsWith("BCA") || upper.startsWith("BNI") || upper.startsWith("BRI") || upper.startsWith("MANDIRI")) {
    return { method: "va", bankCode: upper };
  }
  return { method: "qris" };
}

const CURATED_VA_BANKS: { code: string; label: string }[] = [
  { code: "BCA", label: "BCA" },
  { code: "BSI", label: "BSI" },
  { code: "PERMATA", label: "PermataBank" },
  { code: "MANDIRI", label: "Mandiri" },
  { code: "BNI", label: "BNI" },
  { code: "MAYBANK", label: "Maybank" },
  { code: "BRI", label: "BRI" },
  { code: "CIMB", label: "CIMB Niaga" },
  { code: "ATM_BERSAMA", label: "ATM Bersama" },
];

const CURATED_EWALLETS: { code: string; label: string; defaultEnabled: boolean; requiresPhone?: boolean }[] = [
  { code: "DANA", label: "DANA", defaultEnabled: true },
  { code: "GOPAY", label: "GoPay", defaultEnabled: false },
  { code: "SHOPEE", label: "ShopeePay", defaultEnabled: true },
  { code: "LINKAJA", label: "LinkAja", defaultEnabled: false },
  { code: "OVO", label: "OVO", defaultEnabled: true, requiresPhone: true },
];

export function getCuratedPaymentOptions(): CheckoutPaymentOption[] {
  return [
    {
      code: "QRIS",
      label: "QRIS (Semua E-Wallet & Mobile Banking)",
      group: "qris",
      enabled: true,
    },
    ...CURATED_VA_BANKS.map((b) => ({
      code: `VA_${b.code}`,
      label: b.label,
      group: "va" as const,
      enabled: true,
    })),
    ...CURATED_EWALLETS.map((w) => ({
      code: `EWALLET_${w.code}`,
      label: w.label,
      group: "ewallet" as const,
      enabled: w.defaultEnabled,
      requiresPhone: w.requiresPhone,
    })),
  ];
}

/**
 * Mengambil status aktif metode pembayaran pilihan dari BorderPay (QRIS, 9 Bank VA, 5 Dompet Digital) dengan cache 2 menit.
 */
export async function fetchBorderPayMethods(): Promise<CheckoutPaymentOption[]> {
  if (methodsCache && methodsCache.expiresAt > Date.now()) {
    return methodsCache.options;
  }

  const fallback = getCuratedPaymentOptions();
  const apiKey = process.env.BORDERPAY_API_KEY?.trim();
  if (!apiKey) return fallback;

  try {
    const res = await fetch(`${BORDERPAY_BASE_URL}/payment-methods`, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return methodsCache?.options ?? fallback;

    const data = (await res.json()) as BorderPayMethodsRaw;
    const bankMap = new Map(
      (data.va?.banks ?? []).map((b) => [b.code.toUpperCase(), Boolean(b.enabled)]),
    );
    const walletMap = new Map(
      (data.ewallet?.wallets ?? []).map((w) => [w.code.toUpperCase(), Boolean(w.enabled)]),
    );

    const options: CheckoutPaymentOption[] = [
      {
        code: "QRIS",
        label: "QRIS (Semua E-Wallet & Mobile Banking)",
        group: "qris",
        enabled: data.qris?.enabled ?? true,
        gatewayEnabled: data.qris?.enabled ?? true,
      },
      ...CURATED_VA_BANKS.map((b) => {
        const gwOn = Boolean(data.va?.enabled) && (bankMap.get(b.code) ?? false);
        return {
          code: `VA_${b.code}`,
          label: b.label,
          group: "va" as const,
          enabled: gwOn,
          gatewayEnabled: gwOn,
        };
      }),
      ...CURATED_EWALLETS.map((w) => {
        const gwOn = Boolean(data.ewallet?.enabled) && (walletMap.get(w.code) ?? false);
        return {
          code: `EWALLET_${w.code}`,
          label: w.label,
          group: "ewallet" as const,
          enabled: gwOn,
          gatewayEnabled: gwOn,
          requiresPhone: w.requiresPhone,
        };
      }),
    ];

    methodsCache = { options, expiresAt: Date.now() + METHODS_CACHE_TTL_MS };
    return options;
  } catch {
    return methodsCache?.options ?? fallback;
  }
}

/** Metode yang benar-benar bisa dipilih pembeli: aktif di gateway dan tidak dimatikan admin. Dipakai halaman checkout dan API-nya. */
export async function checkoutPaymentOptions(adminMethods: { code: string; enabled: boolean }[]): Promise<CheckoutPaymentOption[]> {
  const gateway = activePaymentProvider() === "borderpay" ? await fetchBorderPayMethods() : [];
  const overrides = new Map(adminMethods.map((m) => [m.code, m.enabled]));
  return (gateway.length > 0 ? gateway : getCuratedPaymentOptions()).map((o) => ({
    ...o,
    enabled: (o.gatewayEnabled ?? o.enabled) && (overrides.get(o.code) ?? true),
  }));
}

/**
 * Membuat transaksi pembayaran nyata via BorderPay REST API v1.
 */
export async function createBorderPayPayment(input: {
  orderCode: string;
  amountIdr: number;
  paymentMethodCode: string;
  customerPhone?: string | null;
  returnUrl?: string | null;
}): Promise<BorderPayPaymentResult> {
  const apiKey = getBorderPayApiKey();
  const { method, bankCode } = parseBorderPayMethodCode(input.paymentMethodCode);

  const payload: Record<string, unknown> = {
    amount: Math.round(input.amountIdr),
    method,
    reference_id: input.orderCode,
  };
  if (bankCode) payload.bank_code = bankCode;
  if (input.customerPhone?.trim()) {
    payload.customer_phone = input.customerPhone.replace(/[^\d+]/g, "");
  }
  if (input.returnUrl?.trim()) {
    const url = input.returnUrl.trim();
    const isTestKey = apiKey.startsWith("bp_test_");
    if (url.startsWith("https://") || isTestKey) {
      payload.return_url = url;
    }
  }

  const signal = AbortSignal.timeout(15_000);
  let res: Response;
  let data: Record<string, unknown>;
  try {
    res = await fetch(`${BORDERPAY_BASE_URL}/payments`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal,
    });
    data = (await res.json().catch((e) => {
      // Batas waktu juga bisa habis saat isi respons dibaca. Jangan anggap tagihan kosong sebagai sukses.
      if (signal.aborted) throw e;
      return {};
    })) as Record<string, unknown>;
  } catch (e) {
    if (signal.aborted) throw new Error("BorderPay tidak merespons. Pesanan ini dibatalkan, silakan coba lagi beberapa saat lagi.");
    throw e;
  }
  if (!res.ok) {
    const nestedErr =
      data.error && typeof data.error === "object"
        ? (data.error as { message?: unknown }).message
        : undefined;
    const msg =
      typeof nestedErr === "string"
        ? nestedErr
        : typeof data.message === "string"
          ? data.message
          : typeof data.error === "string"
            ? data.error
            : `BorderPay gagal memproses transaksi (HTTP ${res.status}).`;
    throw new Error(msg);
  }

  const amount = Number(data.order_amount ?? data.amount ?? input.amountIdr);
  const customerPays = Number(data.customer_pays ?? data.amount ?? input.amountIdr);
  if ((data.reference_id != null && data.reference_id !== input.orderCode) ||
      !Number.isSafeInteger(customerPays) || customerPays < input.amountIdr ||
      (amount !== input.amountIdr && !(data.order_amount == null && data.customer_pays != null && amount === customerPays))) {
    throw new Error("Rincian tagihan BorderPay tidak sesuai pesanan.");
  }
  return {
    referenceId: input.orderCode,
    status: String(data.status ?? "pending"),
    amount,
    customerPays,
    fee: Number(data.fee ?? 0),
    feeBorneBy: typeof data.fee_borne_by === "string" ? data.fee_borne_by : null,
    payUrl: typeof data.pay_url === "string" ? data.pay_url : null,
    qrString: typeof data.qr_string === "string" ? data.qr_string : null,
    vaNumber: typeof data.va_number === "string" ? data.va_number : null,
    vaBank: typeof data.va_bank === "string" ? data.va_bank : null,
    checkoutUrl: typeof data.checkout_url === "string" ? data.checkout_url : null,
    expiresAt: typeof data.expires_at === "string" ? data.expires_at : null,
  };
}

/**
 * Mengecek status transaksi terkini langsung ke BorderPay API (GET /api/v1/payments/{reference_id}).
 */
export async function getBorderPayPaymentStatus(referenceId: string): Promise<BorderPayStatusResult | null> {
  const apiKey = process.env.BORDERPAY_API_KEY?.trim();
  if (!apiKey) return null;

  try {
    const res = await fetch(`${BORDERPAY_BASE_URL}/payments/${encodeURIComponent(referenceId)}`, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Record<string, unknown>;
    return {
      referenceId: String(data.reference_id ?? data.order_id ?? ""),
      status: String(data.status ?? "pending").toLowerCase(),
      amount: Number(data.order_amount ?? data.amount ?? 0),
      paidAt: typeof data.paid_at === "string" ? data.paid_at : null,
      method: typeof data.method === "string" ? data.method : null,
    };
  } catch {
    return null;
  }
}

function timingSafeEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/** Verifikasi header `x-borderpay-token` secara constant-time. */
export function verifyBorderPayWebhookToken(headerToken: string | null): boolean {
  const expected = process.env.BORDERPAY_WEBHOOK_TOKEN?.trim();
  if (!expected || !headerToken) return false;
  return timingSafeEquals(headerToken.trim(), expected);
}

/** Verifikasi opsional HMAC-SHA256 `x-borderpay-signature` atas raw request body. */
export function verifyBorderPayWebhookSignature(rawBody: string, signatureHeader: string | null): boolean {
  const secret = process.env.BORDERPAY_WEBHOOK_SECRET?.trim();
  if (!secret || !signatureHeader) return false;
  const computed = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  return timingSafeEquals(signatureHeader.trim().toLowerCase(), computed.toLowerCase());
}

/** Verifikasi constant-time header `x-callback-token` untuk webhook Xendit. */
export function verifyXenditCallbackToken(headerToken: string | null): boolean {
  const expected = process.env.XENDIT_CALLBACK_TOKEN?.trim();
  if (!expected || !headerToken) return false;
  return timingSafeEquals(headerToken.trim(), expected);
}

/**
 * Adapter pembayaran modular (kompatibel lintas provider).
 */
export async function createProviderInvoice(input: CreateInvoiceInput): Promise<InvoiceResult> {
  const provider = activePaymentProvider();

  if (provider === "borderpay") {
    const bp = await createBorderPayPayment({
      orderCode: input.orderCode,
      amountIdr: input.amountIdr,
      paymentMethodCode: "QRIS",
    });
    return { provider: "borderpay", providerRef: bp.referenceId, paymentUrl: bp.payUrl };
  }

  if (provider === "midtrans") {
    const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim();
    if (!serverKey) throw new Error("MIDTRANS_SERVER_KEY belum diatur.");
    const isProd = process.env.MIDTRANS_IS_PRODUCTION === "1";
    const endpoint = isProd
      ? "https://app.midtrans.com/snap/v1/transactions"
      : "https://app.sandbox.midtrans.com/snap/v1/transactions";

    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${Buffer.from(`${serverKey}:`).toString("base64")}`,
      },
      body: JSON.stringify({
        transaction_details: { order_id: input.orderCode, gross_amount: input.amountIdr },
        customer_details: { first_name: input.customerName, email: input.customerEmail },
        item_details: [{ id: input.orderCode, price: input.amountIdr, quantity: 1, name: input.productName.slice(0, 50) }],
      }),
    });
    if (!res.ok) throw new Error(`Midtrans error: HTTP ${res.status}`);
    const data = (await res.json()) as { token: string; redirect_url: string };
    return { provider: "midtrans", providerRef: data.token, paymentUrl: data.redirect_url };
  }

  if (provider === "xendit") {
    const secretKey = process.env.XENDIT_SECRET_KEY?.trim();
    if (!secretKey) throw new Error("XENDIT_SECRET_KEY belum diatur.");
    const res = await fetch("https://api.xendit.co/v2/invoices", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${Buffer.from(`${secretKey}:`).toString("base64")}`,
      },
      body: JSON.stringify({
        external_id: input.orderCode,
        amount: input.amountIdr,
        payer_email: input.customerEmail,
        description: input.productName,
        currency: "IDR",
      }),
    });
    if (!res.ok) throw new Error(`Xendit error: HTTP ${res.status}`);
    const data = (await res.json()) as { id: string; invoice_url: string };
    return { provider: "xendit", providerRef: data.id, paymentUrl: data.invoice_url };
  }

  return {
    provider: "sandbox",
    providerRef: `sbx_${crypto.randomBytes(6).toString("hex")}`,
    paymentUrl: null,
  };
}

/** Verifikasi signature SHA-512 webhook Midtrans. */
export function verifyMidtransSignature(params: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  signatureKey: string;
}): boolean {
  const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim();
  if (!serverKey) return false;
  const expected = crypto
    .createHash("sha512")
    .update(`${params.orderId}${params.statusCode}${params.grossAmount}${serverKey}`)
    .digest("hex");
  return timingSafeEquals(expected, params.signatureKey);
}
