"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useCompareDockVisible } from "./CompareDock";
import { ArrowUp, ArrowUpRight, Check, Copy, Maximize2, Minimize2, RotateCcw, Square, X } from "lucide-react";

type LinkCard = {
  title: string;
  subtitle: string;
  href: string;
  badge?: string;
  logo?: string | null;
  singkatan?: string | null;
};

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  statusText?: string;
  links?: LinkCard[];
  followups?: string[];
  isError?: boolean;
  retryText?: string;
};

const STORAGE_KEY = "portalcpns:chat:v1";

function getQuickPrompts(pathname: string): string[] {
  if (pathname.startsWith("/formasi/")) {
    return [
      "Ringkas syarat & dokumen wajib formasi ini",
      "Cocokkan jurusan & usiaku dengan formasi ini",
      "Bandingkan formasi ini dengan instansi lain",
      "Kapan jadwal SKD & batas daftar SSCASN?",
    ];
  }
  if (pathname.startsWith("/instansi/")) {
    return [
      "Apa syarat khusus di surat edaran instansi ini?",
      "Berapa IPK minimal & syarat fisiknya?",
      "Tahapan SKB & bobot penilaian di instansi ini",
      "Bandingkan passing grade SKD 2026",
    ];
  }
  if (pathname.startsWith("/cari")) {
    return [
      "Cari formasi S-1 Informatika atau Sistem Informasi",
      "Formasi CPNS 2026 yang terbuka semua jurusan",
      "Bandingkan Pranata Komputer BPS vs Kemenimipas",
      "Bagaimana cara cek padanan nama jurusan di SSCASN?",
    ];
  }
  if (pathname.startsWith("/statistik")) {
    return [
      "Instansi mana dengan rasio pelamar paling longgar?",
      "Bagaimana strategi memilih formasi berdasarkan rasio?",
      "Bandingkan passing grade SKD Umum vs Cumlaude",
      "Rekomendasikan tryout SKD gratis untuk pemula",
    ];
  }
  if (pathname.startsWith("/informasi")) {
    return [
      "Kapan batas akhir pendaftaran SSCASN 2026?",
      "Instansi mana saja yang mewajibkan TOEFL?",
      "Syarat swafoto & pasfoto resmi SSCASN 2026",
      "Rangkum jadwal SKD dan SKB CPNS 2026",
    ];
  }
  if (pathname.startsWith("/paket")) {
    return [
      "Apa saja fitur tryout gratis di Portal CPNS?",
      "Bagaimana sistem penilaian & pembahasan SKD?",
      "Bandingkan passing grade SKD 2026 tiap jalur",
      "Kapan jadwal pelaksanaan SKD CPNS 2026?",
    ];
  }
  if (pathname.startsWith("/padanan")) {
    return [
      "Kenapa nama prodi di ijazah harus sama persis di SSCASN?",
      "Cari formasi untuk jurusan S-1 Manajemen",
      "Formasi CPNS 2026 yang terbuka untuk semua jurusan S-1",
      "Tips aman lolos seleksi administrasi tanpa TMS",
    ];
  }
  if (pathname.startsWith("/sanggah")) {
    return [
      "Kapan jadwal masa sanggah CPNS 2026?",
      "Kesalahan apa yang bisa & tidak bisa disanggah?",
      "Tips menyusun kalimat sanggah administrasi",
      "Syarat swafoto & pasfoto SSCASN",
    ];
  }
  return [
    "Formasi S-1 Informatika apa saja?",
    "Syarat khusus Kemenhut & BPS di surat edaran",
    "Bandingkan Pranata Komputer BPS vs Kemenimipas",
    "Bandingkan passing grade SKD 2026",
  ];
}

function normalizeInlineMarkdown(raw: string, isStreaming: boolean): string {
  // Rapikan spasi di dalam tanda bintang yang sering ditulis model: "** teks **" -> "**teks**"
  let out = raw.replace(/\*\*\s+([^*\n]+?)\s+\*\*/g, "**$1**");
  if (!isStreaming) {
    // Jika ada ** tidak berpasangan (ganjil), hapus ** nyasar agar tidak tampil mentah
    const boldTokens = out.match(/\*\*/g);
    if (boldTokens && boldTokens.length % 2 === 1) {
      const lastIdx = out.lastIndexOf("**");
      if (lastIdx !== -1) out = out.slice(0, lastIdx) + out.slice(lastIdx + 2);
    }
  }
  return out;
}

function renderInline(text: string, isStreaming = false, depth = 0): ReactNode[] {
  const safe = depth === 0 ? normalizeInlineMarkdown(text, isStreaming) : text;
  if (depth > 3) return [safe];

  // Urutan penting: ***bold italic*** -> **bold** -> ~~strike~~ -> `code` -> [link](href) -> *italic*
  const tokenRegex =
    /(\*\*\*[^*\n]+?\*\*\*|\*\*(?:[^*\n]|\*(?!\*))+?\*\*|~~[^~\n]+?~~|`[^`\n]+?`|\[[^\]]+?\]\([^)]+?\)|(?<!\*)\*(?!\s)(?:[^*\n]+?)(?<!\s)\*(?!\*))/g;
  const parts = safe.split(tokenRegex);
  const out: ReactNode[] = [];

  for (let i = 0; i < parts.length; i += 2) {
    const plain = parts[i];
    if (plain) {
      out.push(<span key={`t-${i}`}>{plain}</span>);
    }
    const token = parts[i + 1];
    if (!token) continue;

    if (token.startsWith("***") && token.endsWith("***") && token.length > 6) {
      out.push(
        <strong key={`bi-${i}`} className="font-semibold italic text-slate-900">
          {renderInline(token.slice(3, -3), isStreaming, depth + 1)}
        </strong>,
      );
      continue;
    }
    if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
      out.push(
        <strong key={`b-${i}`} className="font-semibold text-slate-900">
          {renderInline(token.slice(2, -2), isStreaming, depth + 1)}
        </strong>,
      );
      continue;
    }
    if (token.startsWith("~~") && token.endsWith("~~") && token.length > 4) {
      out.push(
        <del key={`s-${i}`} className="text-slate-400">
          {renderInline(token.slice(2, -2), isStreaming, depth + 1)}
        </del>,
      );
      continue;
    }
    if (token.startsWith("`") && token.endsWith("`") && token.length > 2) {
      out.push(
        <code
          key={`c-${i}`}
          className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11.5px] text-slate-900"
        >
          {token.slice(1, -1)}
        </code>,
      );
      continue;
    }
    const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
    if (linkMatch) {
      const [, label, href] = linkMatch;
      if (href.startsWith("/")) {
        out.push(
          <Link
            key={`l-${i}`}
            href={href}
            className="font-medium text-chat underline decoration-chat/30 underline-offset-2 hover:decoration-chat"
          >
            {label}
          </Link>,
        );
      } else if (/^https?:\/\//i.test(href)) {
        out.push(
          <a
            key={`a-${i}`}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-chat underline decoration-chat/30 underline-offset-2 hover:decoration-chat"
          >
            {label}
          </a>,
        );
      } else {
        out.push(<span key={`x-${i}`}>{label}</span>);
      }
      continue;
    }
    if (token.startsWith("*") && token.endsWith("*") && token.length > 2) {
      out.push(
        <em key={`em-${i}`} className="italic text-slate-700">
          {renderInline(token.slice(1, -1), isStreaming, depth + 1)}
        </em>,
      );
      continue;
    }
    out.push(<span key={`f-${i}`}>{token}</span>);
  }

  return out;
}

function parseTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());
}

function isTableSeparator(line: string): boolean {
  const t = line.trim();
  return /^\|?[\s:-]+\|[\s|:-]+$/.test(t);
}

/** Renderer Markdown ringan & rapi: mendukung tabel, heading, blockquote, divider, daftar bertingkat, bold/italic, code, dan link. */
function RichMarkdown({ text, isStreaming = false }: { text: string; isStreaming?: boolean }) {
  const lines = text.split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const trimmed = raw.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Horizontal rule (--- / ***)
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(<hr key={`hr-${i}`} className="my-2 border-t border-slate-200/80" />);
      i += 1;
      continue;
    }

    // Blockquote (> ...)
    if (/^>\s?/.test(trimmed)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={`bq-${i}`}
          className="my-1.5 rounded-r-xl border-l-[3px] border-chat/60 bg-slate-50 px-3 py-2 text-[12px] leading-[1.55] text-slate-700"
        >
          {quoteLines.map((ql, qi) => (
            <p key={qi} className={qi > 0 ? "mt-1" : ""}>
              {renderInline(ql, isStreaming)}
            </p>
          ))}
        </blockquote>,
      );
      continue;
    }

    // Markdown Table
    if (trimmed.includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = parseTableRow(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes("|") && !isTableSeparator(lines[i])) {
        rows.push(parseTableRow(lines[i]));
        i += 1;
      }
      blocks.push(
        <div
          key={`tbl-${i}`}
          className="my-2 overflow-x-auto rounded-xl border border-[#E5E7EB] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
        >
          <table className="w-full border-collapse text-left text-[11.5px]">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50">
                {headers.map((h, hi) => (
                  <th
                    key={hi}
                    className="whitespace-nowrap px-2.5 py-2 font-semibold text-slate-700"
                  >
                    {renderInline(h, isStreaming)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row, ri) => (
                <tr key={ri} className="hover:bg-surface">
                  {headers.map((_, ci) => (
                    <td key={ci} className="px-2.5 py-1.5 align-top text-slate-800 tabular-nums">
                      {renderInline(row[ci] ?? "", isStreaming)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    // Heading (### / ##)
    const headingMatch = /^#{1,4}\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      blocks.push(
        <p key={`h-${i}`} className="pt-1 text-[13px] font-semibold tracking-[-0.01em] text-slate-900">
          {renderInline(headingMatch[1], isStreaming)}
        </p>,
      );
      i += 1;
      continue;
    }

    // Unordered list block (mendukung sub-bullet bertingkat via indentasi)
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: { text: string; nested: boolean }[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        const leadingSpaces = lines[i].match(/^(\s*)/)?.[1].length ?? 0;
        items.push({
          text: lines[i].trim().replace(/^[-*•]\s+/, ""),
          nested: leadingSpaces >= 2,
        });
        i += 1;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="space-y-1.5">
          {items.map((item, idx) => (
            <li key={idx} className={`flex items-start gap-2 ${item.nested ? "pl-4" : ""}`}>
              <span
                aria-hidden
                className={
                  item.nested
                    ? "mt-[7px] size-1 shrink-0 rounded-full border border-slate-500"
                    : "mt-[7px] size-1.5 shrink-0 rounded-full bg-chat/65"
                }
              />
              <span className="min-w-0 flex-1 leading-[1.55]">{renderInline(item.text, isStreaming)}</span>
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    // Ordered list block
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: { num: string; text: string }[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        const m = /^(\d+)\.\s+(.+)$/.exec(lines[i].trim());
        if (m) items.push({ num: m[1], text: m[2] });
        i += 1;
      }
      blocks.push(
        <ol key={`ol-${i}`} className="space-y-1.5">
          {items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="mt-[1px] shrink-0 text-[11.5px] font-semibold tabular-nums text-chat">
                {item.num}.
              </span>
              <span className="min-w-0 flex-1 leading-[1.55]">{renderInline(item.text, isStreaming)}</span>
            </li>
          ))}
        </ol>,
      );
      continue;
    }

    // Regular paragraph
    blocks.push(
      <p key={`p-${i}`} className="leading-[1.55]">
        {renderInline(trimmed, isStreaming)}
      </p>,
    );
    i += 1;
  }

  return <div className="space-y-2">{blocks}</div>;
}

function CardLogo({ logo, singkatan }: { logo?: string | null; singkatan?: string | null }) {
  const [broken, setBroken] = useState(false);
  if (logo && !broken) {
    return (
      <span className="inline-flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-50 p-1 ring-1 ring-black/[0.05]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logo}
          alt=""
          width={24}
          height={24}
          onError={() => setBroken(true)}
          className="size-6 object-contain"
        />
      </span>
    );
  }
  const initials = (singkatan || "CP").slice(0, 3).toUpperCase();
  return (
    <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-xl bg-chat-soft text-[10px] font-bold tracking-tight text-chat ring-1 ring-chat/10">
      {initials}
    </span>
  );
}

const PROMO_BUBBLE_KEY = "portalcpns_zoey_tryout_bubble_ts";
const PROMO_COOLDOWN_MS = 30 * 60 * 1000; // 30 menit
const PROMO_EXCLUDED_PREFIXES = ["/tryout", "/checkout", "/admin", "/masuk", "/daftar", "/lupa-password", "/dashboard", "/latihan"];

export function CpnsChatWidget() {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const toggle = () => setOpen(v => !v);
    window.addEventListener("dashboard:zoey", toggle);
    return () => window.removeEventListener("dashboard:zoey", toggle);
  }, []);
  const [promoOpen, setPromoOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickToBottomRef = useRef(true);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const hydratedRef = useRef(false);
  const quickPrompts = getQuickPrompts(pathname);
  const dockVisible = useCompareDockVisible();
  const [tucked, setTucked] = useState(false);
  const [freeCounts, setFreeCounts] = useState<{ skdFull: number; skb: number } | null>(null);

  // Di HP, maskot mengecil saat menggulir ke bawah agar tidak menutupi kuota & tombol; kembali saat digulir ke atas
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 8) return;
      setTucked(y > last && y > 160);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!promoOpen || freeCounts) return;
    const controller = new AbortController();
    fetch("/api/tryout/gratis", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (typeof d?.skdFull === "number" && typeof d?.skb === "number") setFreeCounts(d);
      })
      .catch(() => {
        /* tanpa jumlah pun promo tetap benar */
      });
    return () => controller.abort();
  }, [promoOpen, freeCounts]);

  const dismissPromo = () => {
    setPromoOpen(false);
    try {
      localStorage.setItem(PROMO_BUBBLE_KEY, String(Date.now()));
    } catch {
      /* abaikan */
    }
  };

  useEffect(() => {
    if (open) {
      setPromoOpen(false);
      return;
    }
    const isExcluded = PROMO_EXCLUDED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
    if (isExcluded) {
      setPromoOpen(false);
      return;
    }
    try {
      const lastShown = Number(localStorage.getItem(PROMO_BUBBLE_KEY) || "0");
      if (lastShown && Date.now() - lastShown < PROMO_COOLDOWN_MS) return;
    } catch {
      /* abaikan bila localStorage diblokir */
    }
    const timer = window.setTimeout(() => {
      setPromoOpen(true);
      try {
        localStorage.setItem(PROMO_BUBBLE_KEY, String(Date.now()));
      } catch {
        /* abaikan */
      }
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [pathname, open]);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ChatMessage[];
        if (Array.isArray(parsed) && parsed.length > 0) setMessages(parsed.slice(-16));
      }
    } catch {
      /* abaikan bila sessionStorage diblokir */
    } finally {
      hydratedRef.current = true;
    }
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-16)));
    } catch {
      /* abaikan */
    }
  }, [messages]);

  useEffect(() => {
    if (!open || !stickToBottomRef.current) return;
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [open, messages, busy]);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 112)}px`;
  }, [input]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    const t = window.setTimeout(() => inputRef.current?.focus(), 80);
    return () => {
      abortRef.current?.abort();
      window.removeEventListener("keydown", onKeyDown);
      window.clearTimeout(t);
    };
  }, [open]);

  function stopGenerating() {
    abortRef.current?.abort();
    abortRef.current = null;
    setBusy(false);
  }

  async function copyReply(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      /* abaikan bila clipboard diblokir */
    }
  }

  async function sendMessage(rawText: string, replaceErrorId?: string) {
    const text = rawText.trim();
    if (!text || busy || abortRef.current) return;

    const controller = new AbortController();
    abortRef.current = controller;
    stickToBottomRef.current = true;

    const baseMessages = replaceErrorId
      ? messages.filter((m) => m.id !== replaceErrorId)
      : messages;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
    };
    const assistantId = `a-${Date.now() + 1}`;
    const alreadyHasSameUserTail =
      replaceErrorId && baseMessages[baseMessages.length - 1]?.role === "user" && baseMessages[baseMessages.length - 1]?.content === text;
    const nextHistory = alreadyHasSameUserTail ? baseMessages : [...baseMessages, userMsg];
    setMessages([...nextHistory, { id: assistantId, role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          pathname,
          messages: nextHistory
            .filter((m) => !m.isError && m.content.trim().length > 0)
            .slice(-6)
            .map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const contentType = res.headers.get("content-type") || "";
      if (!res.ok || !contentType.includes("text/event-stream") || !res.body) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: data.error || "Layanan Zoey sedang sibuk sebentar. Silakan coba kirim ulang.",
                  statusText: undefined,
                  isError: true,
                  retryText: text,
                }
              : m,
          ),
        );
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let currentEvent = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let idx: number;
        while ((idx = buffer.indexOf("\n")) !== -1) {
          const line = buffer.slice(0, idx).trim();
          buffer = buffer.slice(idx + 1);

          if (!line) {
            currentEvent = "";
            continue;
          }
          if (line.startsWith("event:")) {
            currentEvent = line.slice(6).trim();
            continue;
          }
          if (!line.startsWith("data:")) continue;
          const rawJson = line.slice(5).trim();
          if (!rawJson) continue;

          try {
            const payload = JSON.parse(rawJson) as {
              text?: string;
              links?: LinkCard[];
              items?: string[];
              message?: string;
            };
            if (currentEvent === "status" && payload.text) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, statusText: payload.text } : m,
                ),
              );
            } else if (currentEvent === "delta" && payload.text) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, content: m.content + payload.text, statusText: undefined } : m,
                ),
              );
            } else if (currentEvent === "links" && Array.isArray(payload.links)) {
              setMessages((prev) =>
                prev.map((m) => (m.id === assistantId ? { ...m, links: payload.links } : m)),
              );
            } else if (currentEvent === "followups" && Array.isArray(payload.items)) {
              setMessages((prev) =>
                prev.map((m) => (m.id === assistantId ? { ...m, followups: payload.items } : m)),
              );
            } else if (currentEvent === "error") {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? {
                        ...m,
                        content: payload.message || "Gagal memproses balasan. Silakan coba lagi.",
                        statusText: undefined,
                        isError: true,
                        retryText: text,
                      }
                    : m,
                ),
              );
            }
          } catch {
            /* abaikan potongan JSON */
          }
        }
      }
    } catch (err) {
      if (controller.signal.aborted || (err as { name?: string })?.name === "AbortError") {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: m.content.trim() ? m.content : "Dihentikan.", statusText: undefined }
              : m,
          ),
        );
      } else {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: "Koneksi terputus. Pastikan internet aktif lalu coba kirim ulang.",
                  statusText: undefined,
                  isError: true,
                  retryText: text,
                }
              : m,
          ),
        );
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setBusy(false);
      }
    }
  }

  function resetChat() {
    abortRef.current?.abort();
    abortRef.current = null;
    setBusy(false);
    setMessages([]);
    setInput("");
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      /* abaikan */
    }
  }

  const bottomOffsetCls = pathname?.startsWith("/dashboard")
    ? "bottom-[74px] lg:bottom-5"
    : pathname?.startsWith("/formasi/")
      ? dockVisible
        ? "bottom-[140px] sm:bottom-5"
        : "bottom-[72px] sm:bottom-5"
      : dockVisible
        ? "bottom-[76px] sm:bottom-5"
        : "bottom-4 sm:bottom-5";

  return (
    <div className={`${pathname?.startsWith("/dashboard") ? "dashboard-theme" : ""} no-print fixed right-3 flex flex-col items-end sm:right-5 ${open ? "bottom-[max(12px,env(safe-area-inset-bottom))] z-50 sm:bottom-5" : `z-40 ${bottomOffsetCls}`}`}>
      {/* Popup Chat Clean Soft-White Muse-Style */}
      {open && (
        <section
          role="dialog"
          aria-label="Zoey — Asisten Portal CPNS 2026"
          className={`relative mb-2.5 mt-7 flex flex-col rounded-[24px] border border-slate-200/80 bg-surface shadow-[0_24px_64px_-16px_rgba(15,23,42,0.22)] transition-[width,max-width,height] duration-200 ease-out sm:mb-3 sm:mt-8 sm:rounded-[28px] ${
            expanded
              ? "h-[min(680px,calc(100dvh-116px))] w-[calc(100vw-24px)] max-w-[640px] sm:h-[min(680px,calc(100dvh-132px))] sm:w-[calc(100vw-28px)]"
              : "h-[min(560px,calc(100dvh-116px))] w-[calc(100vw-24px)] max-w-[420px] sm:h-[min(570px,calc(100dvh-148px))] sm:w-[calc(100vw-28px)]"
          }`}
        >
          {/* Muse-style Compact Top-Center Keyhole Badge */}
          <div className="pointer-events-none absolute -top-6 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center">
            <span className="relative z-10 inline-flex size-12 items-center justify-center rounded-full bg-surface shadow-[0_2px_10px_-2px_rgba(15,23,42,0.08)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/zoey-animated.webp?v=5"
                alt="Zoey — Asisten Portal CPNS"
                width={44}
                height={44}
                draggable={false}
                className="size-[44px] select-none object-contain"
              />
            </span>
            <span className="-mt-2 inline-flex items-center justify-center rounded-full bg-surface px-4 pb-1.5 pt-2 text-[13.5px] font-semibold leading-none tracking-[-0.02em] text-slate-900 shadow-[0_8px_22px_-6px_rgba(15,23,42,0.12)]">
              Zoey
            </span>
          </div>

          {/* Minimal Top Action Bar */}
          <header className="flex h-[54px] shrink-0 items-center justify-end gap-1 rounded-t-[28px] bg-surface px-3 pt-1">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={resetChat}
                title="Mulai percakapan baru"
                aria-label="Mulai percakapan baru"
                className="inline-flex size-8 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-200/60 hover:text-slate-900"
              >
                <RotateCcw aria-hidden className="size-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              title={expanded ? "Perkecil tampilan chat" : "Perlebar tampilan chat"}
              aria-label={expanded ? "Perkecil tampilan chat" : "Perlebar tampilan chat"}
              className="hidden size-8 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-200/60 hover:text-slate-900 sm:inline-flex"
            >
              {expanded ? (
                <Minimize2 aria-hidden className="size-3.5" />
              ) : (
                <Maximize2 aria-hidden className="size-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              title="Tutup chat"
              aria-label="Tutup chat"
              className="inline-flex size-8 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-200/60 hover:text-slate-900"
            >
              <X aria-hidden className="size-4" />
            </button>
          </header>

          {/* Body */}
          <div
            ref={scrollRef}
            onScroll={() => {
              const el = scrollRef.current;
              if (!el) return;
              stickToBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
            }}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-chat-canvas px-3.5 pb-4 pt-3 sm:px-4"
          >
            {messages.length === 0 ? (
              <div className="flex min-h-full flex-col items-center justify-center px-1 text-center">
                <h3 className="text-[16px] font-semibold tracking-[-0.02em] text-slate-900">
                  Halo, aku Zoey
                </h3>
                <p className="mt-1.5 max-w-[300px] text-[12.5px] leading-relaxed text-slate-500">
                  Asisten Portal CPNS 2026 untuk cari formasi, cek syarat administrasi, surat edaran instansi, dan jadwal resmi BKN.
                </p>

                <div className={`mt-5 grid w-full gap-2 ${expanded ? "grid-cols-2" : "grid-cols-1"}`}>
                  {quickPrompts.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void sendMessage(q)}
                      className="group flex items-center justify-between gap-2 rounded-2xl border border-slate-200/75 bg-white px-3.5 py-2.5 text-left text-[12.5px] font-medium text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all hover:-translate-y-px hover:border-chat/30 hover:bg-chat-soft hover:text-slate-900"
                    >
                      <span className="min-w-0 [overflow-wrap:anywhere]">{q}</span>
                      <ArrowUpRight
                        aria-hidden
                        className="size-3.5 shrink-0 text-slate-400 transition-colors group-hover:text-chat"
                      />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((m, idx) => {
                  const isLast = idx === messages.length - 1;
                  const isEmptyStreaming = m.role === "assistant" && !m.content && !m.isError;
                  const isMessageStreaming = busy && isLast && m.role === "assistant" && !m.isError;
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
                    >
                      {isEmptyStreaming ? (
                        <div className="inline-flex items-center gap-2 rounded-[20px] rounded-bl-md border border-slate-200/70 bg-white px-3.5 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                          <span className="inline-flex items-center gap-1">
                            <span className="size-1.5 animate-bounce rounded-full bg-chat/70 [animation-delay:-0.2s]" />
                            <span className="size-1.5 animate-bounce rounded-full bg-chat/70 [animation-delay:-0.1s]" />
                            <span className="size-1.5 animate-bounce rounded-full bg-chat/70" />
                          </span>
                          {m.statusText && (
                            <span className="text-[12px] font-medium text-slate-500">{m.statusText}</span>
                          )}
                        </div>
                      ) : (
                        <div
                          className={`text-[13px] ${
                            m.role === "user"
                              ? "max-w-[84%] rounded-[20px] rounded-br-[6px] bg-chat px-3.5 py-2.5 leading-relaxed text-white shadow-[0_6px_16px_-6px_rgba(42,35,35,0.18)] whitespace-pre-wrap"
                              : m.isError
                                ? "max-w-[94%] rounded-[20px] rounded-bl-[6px] border border-maroon-200/80 bg-maroon-50/90 px-3.5 py-2.5 leading-relaxed text-maroon-800"
                                : "max-w-[96%] rounded-[20px] rounded-bl-[6px] border border-slate-200/70 bg-white px-3.5 py-2.5 text-slate-800 shadow-[0_2px_8px_-4px_rgba(15,23,42,0.06)]"
                          }`}
                        >
                          {m.role === "user" ? m.content : <RichMarkdown text={m.content} isStreaming={isMessageStreaming} />}
                        </div>
                      )}

                      {m.isError && m.retryText && !busy && (
                        <button
                          type="button"
                          onClick={() => void sendMessage(m.retryText!, m.id)}
                          className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-maroon-200 bg-white px-3 py-1 text-[11.5px] font-semibold text-chat shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:bg-maroon-50"
                        >
                          <RotateCcw aria-hidden className="size-3" />
                          <span>Coba lagi</span>
                        </button>
                      )}

                      {m.role === "assistant" && !m.isError && m.content.trim().length > 0 && !(busy && m.id === messages[messages.length - 1]?.id) && (
                        <button
                          type="button"
                          onClick={() => void copyReply(m.id, m.content)}
                          className="mt-1 inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-[11px] font-medium text-slate-400 transition-colors hover:bg-slate-200/50 hover:text-slate-600"
                        >
                          {copiedId === m.id ? (
                            <>
                              <Check aria-hidden className="size-3 text-emerald-600" />
                              <span className="text-emerald-700">Tersalin</span>
                            </>
                          ) : (
                            <>
                              <Copy aria-hidden className="size-3" />
                              <span>Salin</span>
                            </>
                          )}
                        </button>
                      )}

                      {m.links && m.links.length > 0 && (
                        <div className="mt-2.5 w-full max-w-[98%]">
                          <p className="mb-1.5 px-1 text-[11px] font-semibold uppercase tracking-[0.04em] text-slate-500">
                            Rekomendasi terkait
                          </p>
                          <div className={`grid gap-2 ${expanded ? "grid-cols-2" : "grid-cols-1"}`}>
                            {m.links.map((card) => (
                              <Link
                                key={card.href}
                                href={card.href}
                                onClick={() => setOpen(false)}
                                className="group flex items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-white p-2.5 shadow-[0_2px_8px_-4px_rgba(15,23,42,0.06)] transition-all hover:-translate-y-px hover:border-chat/35 hover:bg-chat-soft hover:shadow-[0_8px_20px_-10px_rgba(42,35,35,0.14)]"
                              >
                                <CardLogo logo={card.logo} singkatan={card.singkatan} />
                                <div className="min-w-0 flex-1">
                                  <p className="[overflow-wrap:anywhere] text-[12.5px] font-semibold text-slate-900 transition-colors group-hover:text-chat">
                                    {card.title}
                                  </p>
                                  <p className="truncate text-[11px] text-slate-500">{card.subtitle}</p>
                                </div>
                                <div className="flex shrink-0 items-center gap-1">
                                  {card.badge && (
                                    <span className="rounded-full bg-chat-soft px-2 py-0.5 text-[10.5px] font-semibold text-chat tabular-nums">
                                      {card.badge}
                                    </span>
                                  )}
                                  <ArrowUpRight
                                    aria-hidden
                                    className="size-3.5 text-slate-400 transition-colors group-hover:text-chat"
                                  />
                                </div>
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}

                      {m.role === "assistant" &&
                        !busy &&
                        m.id === messages[messages.length - 1]?.id &&
                        m.followups &&
                        m.followups.length > 0 && (
                          <div className="mt-2.5 flex max-w-[98%] flex-wrap gap-1.5">
                            {m.followups.map((q) => (
                              <button
                                key={q}
                                type="button"
                                onClick={() => void sendMessage(q)}
                                className="inline-flex items-center gap-1 rounded-full border border-slate-200/80 bg-white px-3 py-1.5 text-[11.5px] font-medium text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all hover:border-chat/35 hover:bg-chat-soft/60 hover:text-chat"
                              >
                                <span>{q}</span>
                                <ArrowUpRight aria-hidden className="size-3 shrink-0 opacity-60" />
                              </button>
                            ))}
                          </div>
                        )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="shrink-0 rounded-b-[28px] border-t border-slate-200/70 bg-surface px-3 pb-2.5 pt-2.5"
          >
            <div className="flex items-end gap-2 rounded-2xl border border-slate-200/90 bg-white py-1.5 pl-3.5 pr-1.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all focus-within:border-chat/45 focus-within:ring-2 focus-within:ring-chat/12">
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void sendMessage(input);
                  }
                }}
                maxLength={500}
                disabled={busy}
                placeholder="Tanya Zoey…"
                className="max-h-[112px] min-h-[24px] min-w-0 flex-1 resize-none bg-transparent py-1 text-[13px] leading-[1.45] text-slate-900 placeholder:text-slate-400 focus:outline-none disabled:opacity-60"
              />
              {busy ? (
                <button
                  type="button"
                  onClick={stopGenerating}
                  title="Hentikan jawaban"
                  aria-label="Hentikan jawaban"
                  className="inline-flex size-8 shrink-0 items-center justify-center rounded-xl bg-chat text-white transition-colors hover:bg-chat-hover"
                >
                  <Square aria-hidden className="size-3 fill-current" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim()}
                  aria-label="Kirim pesan"
                  className="inline-flex size-8 shrink-0 items-center justify-center rounded-xl bg-chat text-white shadow-[0_4px_12px_-3px_rgba(42,35,35,0.22)] transition-colors hover:bg-chat-hover disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
                >
                  <ArrowUp aria-hidden className="size-4" />
                </button>
              )}
            </div>
            <p className="mt-1.5 text-center text-[10.5px] text-slate-400">
              Khusus CPNS 2026 · Verifikasi akhir tetap mengacu ke SSCASN BKN
            </p>
          </form>
        </section>
      )}

      {/* Bubble Chat Sapaan Tryout Gratis (muncul 1x per 30 menit di atas Zoey) */}
      {!open && promoOpen && (
        <div
          role="dialog"
          aria-label="Info Tryout Gratis dari Zoey"
          className="relative mr-1 max-w-[268px] animate-[fadeIn_220ms_ease-out] rounded-2xl rounded-br-sm bg-white py-3 pl-3.5 pr-8 text-[13px] leading-[1.45] text-slate-900 shadow-[0_14px_34px_-8px_rgba(15,23,42,0.22)] ring-1 ring-slate-200/90 sm:max-w-[290px]"
        >
          <button
            type="button"
            onClick={dismissPromo}
            aria-label="Tutup pesan Zoey"
            className="absolute right-2 top-2 inline-flex size-6 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X aria-hidden className="size-3.5" />
          </button>
          <Link
            href="/tryout"
            onClick={dismissPromo}
            className="block transition-opacity hover:opacity-85"
          >
            Tersedia{" "}
            <span className="font-semibold text-chat">
              {freeCounts && freeCounts.skdFull > 0
                ? `${freeCounts.skdFull} Tryout SKD penuh${freeCounts.skb > 0 ? ` dan ${freeCounts.skb} Tryout SKB` : ""} gratis`
                : "Tryout SKD & SKB gratis"}
            </span>{" "}
            untuk mengukur kesiapanmu sekarang.{" "}
            <span className="font-semibold text-chat underline decoration-chat/30 underline-offset-2">
              Mulai →
            </span>
          </Link>
          <span
            aria-hidden
            className="pointer-events-none absolute -bottom-1.5 right-6 size-3 rotate-45 border-b border-r border-slate-200/90 bg-white"
          />
        </div>
      )}

      {/* Floating Mascot Launcher Button */}
      <button
        type="button"
        onClick={() => {
          if (promoOpen) dismissPromo();
          setOpen((v) => !v);
        }}
        aria-label={open ? "Tutup chat Zoey" : "Tanya Zoey"}
        aria-expanded={open}
        className={`group relative inline-flex [body:has(#dashboard-zoey)_&]:hidden items-center justify-center transition-all duration-200 active:scale-95 ${
          open
            ? "size-12 rounded-full bg-white text-slate-900 shadow-[0_10px_26px_-6px_rgba(15,23,42,0.22)] hover:-translate-y-0.5"
            : `size-15 origin-bottom-right bg-transparent hover:-translate-y-1 sm:size-[68px] ${tucked && !promoOpen ? "max-sm:translate-x-2 max-sm:scale-[0.55]" : ""}`
        }`}
      >
        {!open && !promoOpen && (
          <span className="pointer-events-none absolute right-[calc(100%+8px)] hidden whitespace-nowrap rounded-full bg-white px-3 py-1.5 text-[12px] font-semibold text-slate-900 opacity-0 shadow-[0_8px_24px_-8px_rgba(15,23,42,0.18)] transition-opacity duration-150 group-hover:opacity-100 sm:inline-flex">
            Tanya Zoey
          </span>
        )}
        {open ? (
          <X aria-hidden className="size-5 text-slate-900" />
        ) : (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src="/images/zoey-animated.webp?v=5"
            alt="Zoey — Asisten Portal CPNS"
            width={68}
            height={68}
            draggable={false}
            className="zoey-float size-16 select-none object-contain drop-shadow-[0_10px_20px_rgba(15,23,42,0.22)] transition-transform duration-200 group-hover:scale-105 sm:size-[72px]"
          />
        )}
      </button>
    </div>
  );
}
