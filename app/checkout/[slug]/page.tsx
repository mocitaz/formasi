import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { SandboxCheckoutClient } from "@/components/SandboxCheckoutClient";
import { getCurrentUser } from "@/lib/auth/session";
import { activePaymentProvider, checkoutPaymentOptions } from "@/lib/payment/adapter";
import { readBankStore } from "@/lib/tryout/bank";
import { findOrderByCode, firstBuyDiscount, listOrdersForUser } from "@/lib/tryout/orders";
import { computeUpgradePricing } from "@/lib/tryout/upgrade";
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
  const store = await readBankStore({ required: true });

  const catalog = store.products.find((p) => p.slug === slug);

  const userEmailLower = user.email.toLowerCase();
  const requestedCode = sp.order?.trim() || null;

  let initialOrder: SandboxOrder | null = null;
  if (requestedCode) {
    const found = await findOrderByCode(requestedCode);
    if (!found || (user.role !== "ADMIN" && (found.snapshot?.buyerId
      ? found.snapshot.buyerId !== user.id : found.userEmail.toLowerCase() !== userEmailLower))) notFound();
    if (found.snapshot?.product.slug !== slug && catalog?.id !== found.productId) notFound();
    initialOrder = found;
  } else {
    // Jika user refresh / kembali ke halaman checkout tanpa ?order=, pulihkan tagihan PENDING aktif terakhir
    const oneHourAgo = Date.now() - 60 * 60 * 1000;
    const latestPending = (await listOrdersForUser(user.email, user.id)).find((o) => {
      if (o.productId !== catalog?.id || o.status !== "PENDING") return false;
      const exp = o.paymentData?.expiresAt ? new Date(o.paymentData.expiresAt).getTime() : null;
      if (exp && exp < Date.now()) return false;
      return new Date(o.createdAt).getTime() >= oneHourAgo;
    });
    if (latestPending) initialOrder = latestPending;
  }

  const currentProduct = initialOrder ? store.products.find(p => p.id === initialOrder.productId) : catalog;
  const product = currentProduct?.isActive ? currentProduct : initialOrder?.snapshot?.product ?? (initialOrder && currentProduct);
  if (!product) notFound();
  const paymentOptions = await checkoutPaymentOptions(store.paymentMethods);
  const upgradePricing = computeUpgradePricing(user.activeTier, product, store.products);

  const discount = initialOrder ? null : await firstBuyDiscount(user, upgradePricing.finalPriceIdr);

  return (
    <SandboxCheckoutClient
      product={product}
      canReorder={!!currentProduct?.isActive}
      methods={paymentOptions}
      paymentProvider={provider}
      initialOrder={initialOrder}
      initialOrderCode={initialOrder?.orderCode ?? null}
      defaultUser={{ name: user.name, email: user.email, avatarUrl: user.avatarUrl }}
      upgradePricing={upgradePricing}
      initialVoucher={discount && { code: discount.code, discountIdr: discount.discountIdr, finalIdr: discount.finalIdr }}
    />
  );
}
