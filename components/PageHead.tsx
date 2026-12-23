import { Breadcrumbs } from "./ui";

export type HeadStat = { k: string; v: React.ReactNode; tone?: "red" | "green" | "muted" };

type Props = {
  crumb: string;
  eyebrow: React.ReactNode;
  title: React.ReactNode;
  desc?: React.ReactNode;
  /** Tombol aksi di kanan judul. */
  actions?: React.ReactNode;
  /** Angka ringkas di bawah judul: teks polos dengan pemisah, bukan kotak. */
  stats?: HeadStat[];
};

const TONE = { red: "text-maroon-600", green: "text-emerald-600", muted: "text-[#C7C7CC]" } as const;

/** Header halaman tanpa banner, selaras /terbaru: breadcrumb, eyebrow merah, judul besar, aksi, dan strip angka. */
export function PageHead({ crumb, eyebrow, title, desc, actions, stats }: Props) {
  return (
    <>
      <Breadcrumbs items={[{ label: crumb }]} />
      <header className="mt-4 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="min-w-0 max-w-2xl">
          <p className="flex items-center gap-2 text-[12px] font-semibold text-maroon-600">
            {eyebrow}
          </p>
          <h1 className="mt-2 text-[28px] font-semibold leading-[1.1] tracking-[-0.035em] text-ink sm:text-[36px]">{title}</h1>
          {desc && <p className="mt-2 text-[14px] leading-relaxed text-muted">{desc}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-1.5 text-[13px]">{actions}</div>}
      </header>
      {stats && stats.length > 0 && (
        <dl className="mt-6 grid grid-cols-2 gap-y-4 border-y border-[#F0F0F3] py-4 sm:grid-cols-4 sm:divide-x sm:divide-[#F0F0F3]">
          {stats.map((m, i) => (
            <div key={m.k} className={`min-w-0 ${i === 0 ? "sm:pr-6" : "sm:px-6"}`}>
              <dt className="truncate text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">{m.k}</dt>
              <dd className={`mt-1 truncate text-[24px] font-semibold leading-none tracking-[-0.04em] tabular-nums sm:text-[28px] ${m.tone ? TONE[m.tone] : "text-ink"}`}>
                {m.v}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </>
  );
}

/** Tombol aksi header. variant: "primary" (merah), "dark" (gelap), "soft" (abu). */
export const headBtn = (variant: "primary" | "dark" | "soft" | "danger" = "soft") =>
  `inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 font-medium transition-all duration-200 ${
    variant === "primary"
      ? "bg-maroon-600 text-white shadow-[0_8px_18px_-8px_rgba(166,51,60,0.6)] hover:bg-maroon-700"
      : variant === "dark"
        ? "bg-maroon-600 text-white shadow-[0_8px_18px_-8px_rgba(15,23,42,0.5)] hover:bg-maroon-700"
        : variant === "danger"
          ? "bg-[#F5F5F7] text-muted hover:bg-maroon-50 hover:text-maroon-600"
          : "bg-[#F5F5F7] text-ink hover:bg-[#EDEDF0]"
  }`;

/** Kondisi kosong bergaya panel abu dengan ikon. */
export function EmptyPanel({ icon, title, desc, cta }: { icon: React.ReactNode; title: string; desc: React.ReactNode; cta?: React.ReactNode }) {
  return (
    <div className="rounded-[24px] bg-[#F5F5F7] p-3">
      <div className="rounded-2xl bg-white px-6 py-12 text-center sm:py-14">
        <span className="mx-auto inline-flex size-12 items-center justify-center rounded-2xl bg-[#F5F5F7] text-ink">{icon}</span>
        <p className="mt-4 text-[16px] font-semibold tracking-[-0.02em] text-ink">{title}</p>
        <p className="mx-auto mt-1.5 max-w-md text-[13px] leading-relaxed text-muted">{desc}</p>
        {cta && <div className="mt-6 flex justify-center">{cta}</div>}
      </div>
    </div>
  );
}
