"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Logo } from "./Logo";

export type ErrorStateAction =
  | { label: string; href: string; variant?: "primary" | "secondary" }
  | { label: string; onClick: () => void; variant?: "primary" | "secondary" };

type Props = {
  imageSrc: string;
  imageAlt: string;
  title: string;
  description: string;
  actions: ErrorStateAction[];
  standalone?: boolean;
  digest?: string;
};

export function ErrorStateView({
  imageSrc,
  imageAlt,
  title,
  description,
  actions,
  standalone = false,
  digest,
}: Props) {
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [tilt, setTilt] = useState(0);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    lastX: number;
  } | null>(null);

  const hasMoved = Math.abs(pos.x) > 4 || Math.abs(pos.y) > 4;

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
      lastX: e.clientX,
    };
    setDragging(true);
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    const vx = e.clientX - d.lastX;
    d.lastX = e.clientX;

    // Batasi jangkauan drag agar karakter tidak hilang keluar layar
    const maxX = typeof window !== "undefined" ? Math.max(160, window.innerWidth * 0.42) : 320;
    const maxY = typeof window !== "undefined" ? Math.max(140, window.innerHeight * 0.36) : 260;
    const nextX = Math.max(-maxX, Math.min(maxX, d.origX + dx));
    const nextY = Math.max(-maxY, Math.min(maxY, d.origY + dy));

    setPos({ x: nextX, y: nextY });
    setTilt(Math.max(-14, Math.min(14, vx * 0.9)));
  }

  function endDrag(e: React.PointerEvent<HTMLDivElement>) {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragRef.current = null;
    setDragging(false);
    setTilt(0);
  }

  return (
    <div
      className={`relative flex w-full flex-col overflow-hidden bg-white text-slate-900 ${
        standalone ? "min-h-dvh" : "min-h-[72dvh]"
      }`}
    >
      {standalone && (
        <header className="px-6 py-5 sm:px-8">
          <Link href="/" className="inline-flex items-center">
            <Logo size="sm" />
          </Link>
        </header>
      )}

      <div className="mx-auto flex w-full max-w-[460px] flex-1 flex-col items-center justify-center px-6 py-12 text-center">
        {/* Karakter 3D transparan yang bisa di-drag & drop bebas */}
        <div
          role="button"
          tabIndex={0}
          aria-label={`${imageAlt} — seret untuk memindahkan, klik dua kali untuk mengembalikan posisi`}
          title="Seret karakter ke mana saja (klik 2× untuk reset)"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onDoubleClick={() => setPos({ x: 0, y: 0 })}
          onKeyDown={(e) => {
            if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
              setPos({ x: 0, y: 0 });
            }
          }}
          style={{
            transform: `translate3d(${pos.x}px, ${pos.y}px, 0) rotate(${tilt}deg) scale(${dragging ? 1.06 : 1})`,
            filter: dragging
              ? "drop-shadow(0 20px 24px rgba(15, 23, 42, 0.16))"
              : "drop-shadow(0 8px 14px rgba(15, 23, 42, 0.08))",
          }}
          className={`relative z-20 touch-none select-none outline-none ${
            dragging
              ? "cursor-grabbing transition-[filter] duration-150"
              : "cursor-grab transition-all duration-300 ease-out hover:scale-[1.03]"
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageSrc}
            alt={imageAlt}
            width={240}
            height={240}
            draggable={false}
            className="pointer-events-none h-[200px] w-[200px] object-contain sm:h-[235px] sm:w-[235px]"
          />
        </div>

        <h1 className="mt-5 text-[26px] font-semibold leading-[1.2] tracking-[-0.03em] text-slate-900 sm:text-[32px]">
          {title}
        </h1>

        <p className="mt-3 max-w-[380px] text-[14.5px] leading-relaxed text-slate-500">
          {description}
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
          {actions.map((action) => {
            const isPrimary = action.variant !== "secondary";
            const cls = isPrimary
              ? "inline-flex h-10 items-center justify-center rounded-xl bg-maroon-600 px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-maroon-700"
              : "inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-4 text-[13.5px] font-medium text-slate-700 transition-colors hover:bg-slate-100";

            if ("href" in action) {
              return (
                <Link key={action.label} href={action.href} className={cls}>
                  {action.label}
                </Link>
              );
            }
            return (
              <button key={action.label} type="button" onClick={action.onClick} className={cls}>
                {action.label}
              </button>
            );
          })}
        </div>

        {hasMoved && (
          <button
            type="button"
            onClick={() => setPos({ x: 0, y: 0 })}
            className="mt-4 text-[12px] font-medium text-slate-400 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-ink"
          >
            Kembalikan posisi karakter
          </button>
        )}

        {digest && (
          <p className="mt-5 font-mono text-[11px] text-slate-400">
            Kode referensi: {digest}
          </p>
        )}
      </div>
    </div>
  );
}
