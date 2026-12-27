import Link from "next/link";

const TABS = [
  { id: "cari", href: "/cari", label: "Formasi" },
  { id: "instansi", href: "/instansi", label: "Instansi" },
] as const;

export function FormasiHubTabs({ active }: { active: (typeof TABS)[number]["id"] }) {
  return (
    <nav aria-label="Eksplorasi formasi" className="flex gap-7 border-b border-slate-200">
      {TABS.map((t) => (
        <Link key={t.id} href={t.href} aria-current={active === t.id ? "page" : undefined}
          className={`-mb-px inline-flex min-h-11 items-center border-b-2 text-[14px] font-semibold transition-colors ${
            active === t.id ? "border-maroon-600 text-maroon-700" : "border-transparent text-slate-500 hover:text-ink"
          }`}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
