import crypto from "node:crypto";

export type PaymentProviderName = "sandbox" | "midtrans" | "xendit";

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

export function activePaymentProvider(): PaymentProviderName {
  const raw = (process.env.PAYMENT_PROVIDER ?? "sandbox").trim().toLowerCase();
  if (raw === "midtrans" || raw === "xendit") return raw;
  return "sandbox";
}

/**
 * Adapter pembayaran modular:
 * - sandbox: langsung return invoice simulasi tanpa registrasi merchant.
 * - midtrans: Snap API (butuh MIDTRANS_SERVER_KEY).
 * - xendit: Invoice API v2 (butuh XENDIT_SECRET_KEY).
 */
export async function createProviderInvoice(input: CreateInvoiceInput): Promise<InvoiceResult> {
  const provider = activePaymentProvider();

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
  return expected === params.signatureKey;
}
