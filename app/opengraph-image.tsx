import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";

export const alt = "Portal CPNS: tryout CAT, formasi, dan jadwal CPNS 2026";
export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const revalidate = 86400;

export default function Image() {
  return ogImage({
    title: "Wujudkan Langkahmu\nJadi ASN.",
    subtitle: "Tryout CAT, formasi, dan jadwal CPNS 2026",
  });
}
