import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getCurrentUser } from "@/lib/auth/session";
import { isDbConfigured } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Masuk Akun",
  robots: { index: false, follow: false },
};

export default async function MasukPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");
  return (
    <Suspense fallback={<div className="min-h-dvh bg-white" />}>
      <AuthForm mode="login" dbConfigured={isDbConfigured()} />
    </Suspense>
  );
}
