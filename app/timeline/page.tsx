import { permanentRedirect } from "next/navigation";

export default async function TimelineRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ instansi?: string }>;
}) {
  const { instansi } = await searchParams;
  permanentRedirect(instansi ? `/informasi?instansi=${encodeURIComponent(instansi)}` : "/informasi");
}
