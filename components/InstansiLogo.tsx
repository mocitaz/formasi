import Image from "next/image";

type Props = { nama: string; logo: string | null; singkatan: string; size?: number; className?: string };

/** Logo instansi (dari Blob via /logo/*) atau monogram inisial di lingkaran abu-abu. */
export function InstansiLogo({ nama, logo, singkatan, size = 40, className = "" }: Props) {
  if (logo) {
    return (
      <Image
        src={logo}
        alt={`Logo ${nama}`}
        width={size}
        height={size}
        unoptimized
        loading="eager"
        className={`shrink-0 object-contain ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }
  const text = singkatan.length > 4 ? singkatan.slice(0, 4) : singkatan;
  return (
    <span
      aria-label={`Logo ${nama}`}
      role="img"
      className={`inline-flex shrink-0 items-center justify-center rounded-full border border-line bg-surface font-semibold text-muted ${className}`}
      style={{ width: size, height: size, fontSize: Math.max(9, Math.round(size / (text.length > 3 ? 4.4 : 3.2))) }}
    >
      {text}
    </span>
  );
}
