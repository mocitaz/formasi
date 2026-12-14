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

  return (
    <span
      aria-label={name}
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full select-none ${SIZE_MAP[size]} ${
        showImage
          ? "bg-slate-100 ring-1 ring-black/[0.06]"
          : "bg-gradient-to-b from-[#EF4444] to-[#DC2626] text-white ring-1 ring-[#B91C1C]/20"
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
        /* Default profile silhouette (Instagram-style clean user icon on brand red circle) */
        <svg
          viewBox="0 0 36 36"
          fill="none"
          aria-hidden
          className="size-full"
        >
          <circle cx="18" cy="13.5" r="5.6" fill="currentColor" fillOpacity="0.96" />
          <path
            d="M7.5 31.5C8.9 25.4 13.1 22.2 18 22.2C22.9 22.2 27.1 25.4 28.5 31.5"
            fill="currentColor"
            fillOpacity="0.96"
          />
        </svg>
      )}
    </span>
  );
}
