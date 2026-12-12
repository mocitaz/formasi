"use client";

import { useState } from "react";

type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl";

const SIZE_MAP: Record<AvatarSize, string> = {
  xs: "size-6 text-[10.5px]",
  sm: "size-7 text-[11px]",
  md: "size-9 text-[12.5px]",
  lg: "size-11 text-[14px]",
  xl: "size-20 text-[24px]",
};

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function UserAvatar({
  name,
  avatarUrl,
  size = "md",
  tone = "dark",
  className = "",
}: {
  name: string;
  avatarUrl?: string | null;
  size?: AvatarSize;
  tone?: "dark" | "crimson" | "soft";
  className?: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = Boolean(avatarUrl) && failedUrl !== avatarUrl;

  const toneClass =
    tone === "crimson"
      ? "bg-[#DC2626] text-white"
      : tone === "soft"
        ? "bg-slate-200/80 text-[#0F172A]"
        : "bg-[#0F172A] text-white";

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold select-none ${SIZE_MAP[size]} ${
        showImage ? "bg-slate-100 ring-1 ring-black/[0.06]" : toneClass
      } ${className}`}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={avatarUrl!}
          alt={name}
          draggable={false}
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(avatarUrl ?? null)}
          className="size-full object-cover"
        />
      ) : (
        getInitials(name)
      )}
    </span>
  );
}
