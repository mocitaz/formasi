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

  const paymentOptions: CheckoutPaymentOption[] =
    bpMethods.length > 0 ? bpMethods : getCuratedPaymentOptions();

  return (
    <SandboxCheckoutClient
      product={product}
      methods={paymentOptions}
      paymentProvider={provider}
      initialOrderCode={sp.order?.trim() || null}
      defaultUser={{ name: user.name, email: user.email, avatarUrl: user.avatarUrl }}
    />
  );
}
