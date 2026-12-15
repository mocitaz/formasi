import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getCurrentUser } from "@/lib/auth/session";
import { isDbConfigured } from "@/lib/db";
import { isEmailConfigured } from "@/lib/email/brevo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Masuk Akun",
  robots: { index: false, follow: false },
};

export default async function MasukPage() {
  const user = await getCurrentUser();
  if (user) redirect(user.role === "ADMIN" || user.role === "EDITOR" ? "/admin" : "/dashboard");
  const googleEnabled = Boolean(process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim());
  const emailOtpEnabled = isDbConfigured() && isEmailConfigured();
  return (
    <Suspense fallback={<div className="min-h-dvh bg-white" />}>
      <AuthForm mode="login" dbConfigured={isDbConfigured()} googleEnabled={googleEnabled} emailOtpEnabled={emailOtpEnabled} />
    </Suspense>
  );
}
