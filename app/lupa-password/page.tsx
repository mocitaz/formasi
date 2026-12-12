import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ResetPasswordForm } from "@/components/ResetPasswordForm";
import { getCurrentUser } from "@/lib/auth/session";
import { isDbConfigured } from "@/lib/db";
import { isEmailConfigured } from "@/lib/email/brevo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Lupa Kata Sandi",
  robots: { index: false, follow: false },
};

export default async function LupaPasswordPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");
  return <ResetPasswordForm emailReady={isDbConfigured() && isEmailConfigured()} />;
}
