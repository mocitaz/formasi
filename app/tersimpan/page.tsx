import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string }>;
}) {
  const [{ ids }, user] = await Promise.all([searchParams, getCurrentUser()]);
  const target = ids
    ? `/dashboard?tab=tersimpan&ids=${encodeURIComponent(ids)}`
    : "/dashboard?tab=tersimpan";

  if (!user) {
    redirect(`/masuk?next=${encodeURIComponent(target)}`);
  }
  redirect(target);
}
