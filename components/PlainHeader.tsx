import { Breadcrumbs } from "@/components/ui";

/** Kepala halaman tanpa banner: remah roti, judul, dan satu kalimat penjelas. */
export function PlainHeader({ crumb, parent, title, desc, note }: { crumb: string; parent?: { href: string; label: string }; title: string; desc: string; note?: string }) {
  return (
    <header className="max-w-3xl">
      <div className="text-[12px] text-slate-500"><Breadcrumbs items={[...(parent ? [parent] : []), { label: crumb }]} /></div>
      <h1 className="mt-5 text-[24px] leading-tight font-semibold tracking-tight text-ink sm:text-[32px]">{title}</h1>
      <p className="mt-3 text-[14.5px] leading-relaxed text-slate-600">{desc}</p>
      {note && <p className="mt-4 text-[12.5px] text-slate-500">{note}</p>}
    </header>
  );
}
