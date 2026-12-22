import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ResetPasswordForm } from "@/components/ResetPasswordForm";
import { getCurrentUser } from "@/lib/auth/session";
import { isDbConfigured } from "@/lib/db";
import { isEmailConfigured } from "@/lib/email/brevo";
import { safeNextPath } from "@/lib/next-path";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Lupa Kata Sandi",
  robots: { index: false, follow: false },
};

export default async function LupaPasswordPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const [user, { next: rawNext }] = await Promise.all([getCurrentUser(), searchParams]);
  const next = safeNextPath(Array.isArray(rawNext) ? rawNext[0] : rawNext);
  if (user) redirect(next ?? "/dashboard");
  return <ResetPasswordForm emailReady={isDbConfigured() && isEmailConfigured()} next={next} />;
}
