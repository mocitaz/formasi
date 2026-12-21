import { permanentRedirect } from "next/navigation";
import { wildcardFromSlug } from "@/lib/wildcard";

type Props = { params: Promise<{ slug: string }> };

export default async function JurusanSlugRedirectPage({ params }: Props) {
  const { slug } = await params;
  const wild = wildcardFromSlug(slug);
  if (wild) {
    permanentRedirect(`/cari?jenjang=${encodeURIComponent(wild)}`);
  }
  permanentRedirect(`/cari?jurusan=${encodeURIComponent(slug)}`);
}
