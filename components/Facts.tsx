/** Deretan angka ringkas tanpa kotak: dua kolom di HP, sebaris di desktop. */
export function Facts({ items }: { items: { label: string; value: React.ReactNode; note?: React.ReactNode }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-4">
      {items.map((f) => (
        <div key={f.label} className="min-w-0">
          <dt className="text-[12.5px] text-slate-500">{f.label}</dt>
          <dd className="mt-1 truncate text-[20px] leading-tight font-semibold tracking-tight text-ink tabular-nums">{f.value}</dd>
          {f.note && <dd className="mt-0.5 text-[12px] text-slate-500 tabular-nums">{f.note}</dd>}
        </div>
      ))}
    </dl>
  );
}
