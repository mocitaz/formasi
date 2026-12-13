import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { SandboxCheckoutClient } from "@/components/SandboxCheckoutClient";
import { getCurrentUser } from "@/lib/auth/session";
import {
  activePaymentProvider,
  fetchBorderPayMethods,
  getCuratedPaymentOptions,
  type CheckoutPaymentOption,
} from "@/lib/payment/adapter";
import { readBankStore } from "@/lib/tryout/bank";
import { findOrderByCode, listOrdersForUser } from "@/lib/tryout/orders";
import type { SandboxOrder } from "@/lib/tryout/runtime";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Checkout Paket — Portal CPNS",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ order?: string }>;
}) {
  const [{ slug }, sp, user] = await Promise.all([params, searchParams, getCurrentUser()]);
  if (!user) {
    redirect(`/masuk?next=${encodeURIComponent(`/checkout/${slug}`)}`);
  }

  const provider = activePaymentProvider();
  const [store, bpMethods] = await Promise.all([
    readBankStore(),
    provider === "borderpay" ? fetchBorderPayMethods() : Promise.resolve<CheckoutPaymentOption[]>([]),
  ]);

  const product = store.products.find((p) => p.slug === slug && p.isActive);
  if (!product) notFound();

  const userEmailLower = user.email.toLowerCase();
  const requestedCode = sp.order?.trim() || null;

  let initialOrder: SandboxOrder | null = null;
  if (requestedCode) {
    const found = await findOrderByCode(requestedCode);
    if (found && (found.userEmail.toLowerCase() === userEmailLower || user.role === "ADMIN")) initialOrder = found;
  } else {
    // Jika user refresh / kembali ke halaman checkout tanpa ?order=, pulihkan tagihan PENDING aktif terakhir
    const oneHourAgo = Date.now() - 60 * 60 * 1000;
    const latestPending = (await listOrdersForUser(user.email)).find((o) => {
      if (o.productId !== product.id || o.status !== "PENDING") return false;
      const exp = o.paymentData?.expiresAt ? new Date(o.paymentData.expiresAt).getTime() : null;
      if (exp && exp < Date.now()) return false;
      return new Date(o.createdAt).getTime() >= oneHourAgo;
    });
    if (latestPending) initialOrder = latestPending;
  }

  const adminOverrides = new Map(store.paymentMethods.map((m) => [m.code, m.enabled]));
  const baseOptions: CheckoutPaymentOption[] =
    bpMethods.length > 0 ? bpMethods : getCuratedPaymentOptions();
  const paymentOptions: CheckoutPaymentOption[] = baseOptions.map((opt) => {
    const adminOverride = adminOverrides.get(opt.code);
    const gwEnabled = opt.gatewayEnabled ?? opt.enabled;
    return {
      ...opt,
      enabled: gwEnabled && (adminOverride !== undefined ? adminOverride : true),
    };
  });

  return (
    <SandboxCheckoutClient
      product={product}
      methods={paymentOptions}
      paymentProvider={provider}
      initialOrder={initialOrder}
      initialOrderCode={initialOrder?.orderCode ?? requestedCode}
      defaultUser={{ name: user.name, email: user.email, avatarUrl: user.avatarUrl }}
    />
  );
}
