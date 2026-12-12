import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { SandboxCheckoutClient } from "@/components/SandboxCheckoutClient";
import { getCurrentUser } from "@/lib/auth/session";
import { readBankStore } from "@/lib/tryout/bank";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Checkout Paket — Portal CPNS",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/masuk?next=${encodeURIComponent(`/checkout/${slug}`)}`);
  }

  const store = await readBankStore();
  const product = store.products.find((p) => p.slug === slug && p.isActive);
  if (!product) notFound();

  return (
    <div className="container-page pb-20 pt-6">
      <SandboxCheckoutClient
        product={product}
        methods={store.paymentMethods}
        defaultUser={{ name: user.name, email: user.email }}
      />
    </div>
  );
}
