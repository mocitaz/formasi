"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, ChevronUp } from "lucide-react";
import { QuestionContent } from "./QuestionContent";
import type { MateriSubtopic } from "@/data/materi-cpns-2026";

const CAT_STYLE: Record<MateriSubtopic["category"], { badge: string; dot: string }> = {
  TWK: { badge: "bg-[#F5F5F7] text-ink", dot: "bg-[#0F172A]" },
  TIU: { badge: "bg-[#F5F5F7] text-[#475569]", dot: "bg-[#475569]" },
  TKP: { badge: "bg-red-50 text-[#DC2626]", dot: "bg-[#DC2626]" },
};

export function MateriHubClient({ items }: { items: MateriSubtopic[] }) {
  const [cat, setCat] = useState<"ALL" | "TWK" | "TIU" | "TKP">("ALL");
  const [openIds, setOpenIds] = useState<Set<string>>(new Set());

  const filtered = cat === "ALL" ? items : items.filter((m) => m.category === cat);

  const toggle = (id: string) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <section className="space-y-5">
      {/* Header & Filter Segmented */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-ink">Kisi-Kisi &amp; Rumus Cepat</h2>
          <p className="mt-0.5 text-[12.5px] text-muted">Klik &ldquo;Poin Inti&rdquo; pada modul mana pun untuk membuka detail materi.</p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 rounded-2xl bg-[#F5F5F7] p-1">
          {(["ALL", "TWK", "TIU", "TKP"] as const).map((c) => {
            const count = c === "ALL" ? items.length : items.filter((i) => i.category === c).length;
            const active = cat === c;
            return (
              <button
                key={c}
                type="button"
                onClick={() => setCat(c)}
                className={`h-8 rounded-xl px-3.5 text-[12.5px] font-semibold transition-all ${
                  active ? "bg-white text-ink shadow-2xs" : "text-muted hover:text-ink"
                }`}
              >
                {c === "ALL" ? `Semua (${count})` : `${c} (${count})`}
              </button>
            );
          })}
        </div>
      </div>

      {/* Grid Modul 2 Kolom (Simpel, Bersih, Expandable) */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {filtered.map((m) => {
          const style = CAT_STYLE[m.category];
          const isOpen = openIds.has(m.id);

          return (
            <article
              key={m.id}
              className="flex flex-col justify-between rounded-[24px] border border-[#EDEDF0] bg-white p-6 transition-all duration-200 hover:border-[#D8D8DF]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-0.5 text-[11px] font-bold ${style.badge}`}>
                    <span className={`size-1.5 rounded-full ${style.dot}`} />
                    {m.category}
                  </span>
                  <span className="text-[11.5px] font-medium text-muted">{m.weightHint}</span>
                </div>

                <h3 className="mt-3 text-[16px] font-semibold leading-snug tracking-[-0.02em] text-ink">{m.title}</h3>
                <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-muted">{m.summary}</p>

                {/* Cheat-sheet ringkas (subtle neutral surface, bukan kotak kuning ngejreng) */}
                <div className="mt-4 rounded-xl bg-[#FAFAFB] px-3.5 py-2.5 text-[12.5px] text-ink/90">
                  <QuestionContent text={m.cheatSheet} />
                </div>

                {/* Detail 3 Poin Inti (Expandable) */}
                {isOpen && (
                  <ul className="mt-4 space-y-2 border-t border-[#F0F0F3] pt-3.5 text-[13px] text-ink/85">
                    {m.keyPoints.map((pt, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="mt-0.5 font-mono text-[11px] font-bold text-muted">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <QuestionContent text={pt} className="flex-1" />
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#F0F0F3] pt-3.5">
                <button
                  type="button"
                  onClick={() => toggle(m.id)}
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#F5F5F7] px-3 text-[12px] font-semibold text-ink transition-colors hover:bg-[#EDEDF0]"
                >
                  {isOpen ? (
                    <>
                      Tutup Poin <ChevronUp aria-hidden className="size-3.5" />
                    </>
                  ) : (
                    <>
                      Poin Inti ({m.keyPoints.length}) <ChevronDown aria-hidden className="size-3.5" />
                    </>
                  )}
                </button>

                <Link
                  href={`/latihan?topik=${encodeURIComponent(m.drillTopic)}`}
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-ink px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-ink/85"
                >
                  Latih <ArrowRight aria-hidden className="size-3.5" />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
