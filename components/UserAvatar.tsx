"use client";

import { useState } from "react";
import { isAllowedAvatar } from "@/lib/avatar";

type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl";

const SIZE_MAP: Record<AvatarSize, string> = {
  xs: "size-6 text-[10.5px]",
  sm: "size-7 text-[11px]",
  md: "size-9 text-[12.5px]",
  lg: "size-11 text-[14px]",
  xl: "size-20 text-[24px]",
};

export const PRESET_AVATARS: readonly string[] = Array.from(
  { length: 30 },
  (_, i) => `/avatars/preset-${String(i + 1).padStart(2, "0")}.webp`,
);

/** Pilih avatar preset secara acak-deterministik berdasarkan seed (nama/email) agar tiap akun beragam dan konsisten. */
export function getDefaultPresetAvatar(seed: string): string {
  const s = (seed || "cpns").trim().toLowerCase();
  let hash = 2166136261;
  for (let i = 0; i < s.length; i++) {
    hash ^= s.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const idx = (hash >>> 0) % PRESET_AVATARS.length;
  return PRESET_AVATARS[idx];
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const AVATAR_CACHE_VERSION = "2";

export function withAvatarVersion(url: string): string {
  return url.startsWith("/avatars/") ? `${url}?v=${AVATAR_CACHE_VERSION}` : url;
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
  const showCustom = Boolean(avatarUrl) && isAllowedAvatar(avatarUrl!) && failedUrl !== avatarUrl;
  const fallbackSrc = withAvatarVersion(getDefaultPresetAvatar(name));

  return (
    <span
      aria-label={name}
      className={`group/av relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-100 ring-1 ring-black/[0.06] select-none ${SIZE_MAP[size]} ${className}`}
    >
      {showCustom ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={withAvatarVersion(avatarUrl!)}
          alt={name}
          draggable={false}
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(avatarUrl ?? null)}
          className="size-full object-cover transition-transform duration-300 ease-out group-hover/av:scale-105"
        />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={fallbackSrc}
          alt={name}
          draggable={false}
          className="size-full object-cover transition-transform duration-300 ease-out group-hover/av:scale-110 group-hover/av:-rotate-2"
        />
      )}
    </span>
  );
}
