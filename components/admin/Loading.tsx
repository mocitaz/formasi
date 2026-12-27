import { Panel } from "./ui";

/** Satu-satunya efek memuat panel admin. Bentuknya mengikuti halaman yang akan muncul supaya tata letak tidak melompat. */
const Bar = ({ className = "" }: { className?: string }) => <span aria-hidden className={`admin-shimmer block rounded-full ${className}`} />;

const Status = ({ className = "", children }: { className?: string; children: React.ReactNode }) => (
  <div role="status" aria-label="Memuat data" className={`admin-loading ${className}`}>{children}</div>
);

const WIDTHS = ["w-3/5", "w-2/5", "w-1/2", "w-2/3", "w-1/3", "w-[45%]"];

const Rows = ({ count }: { count: number }) => (
  <div className="divide-y divide-black/[0.04]">
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="flex items-center gap-3 px-4 py-2.5">
        <Bar className="size-9 shrink-0 !rounded-lg" />
        <span className="min-w-0 flex-1 space-y-2">
          <Bar className={`h-3 ${WIDTHS[i % WIDTHS.length]}`} />
          <Bar className={`h-2.5 ${WIDTHS[(i + 4) % WIDTHS.length]}`} />
        </span>
        <Bar className="h-5 w-16 shrink-0" />
      </div>
    ))}
  </div>
);

const Card = ({ rows }: { rows: number }) => (
  <Panel>
    <div className="space-y-2 border-b border-black/[0.05] px-4 py-2.5">
      <Bar className="h-3.5 w-36" />
      <Bar className="h-2.5 w-52 max-w-full" />
    </div>
    <Rows count={rows} />
  </Panel>
);

/** Baris daftar di dalam panel yang sudah tampil, misalnya saat saringan berganti. */
export function RowsLoading({ rows = 5 }: { rows?: number }) {
  return <Status><Rows count={rows} /></Status>;
}

const StatBars = () => (
  <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
    {[0, 1, 2, 3].map((i) => <div key={i} className="space-y-3.5 rounded-xl border border-slate-200/70 p-3.5 sm:p-4"><Bar className="h-3 w-24" /><Bar className="h-6 w-20" /><Bar className="h-2.5 w-28" /></div>)}
  </div>
);

/** Ringkasan: judul, empat angka, lalu grafik dan antrean. */
export function OverviewLoading() {
  return (
    <Status className="mx-auto max-w-[1080px] space-y-6">
      <div className="space-y-2.5"><Bar className="h-5 w-32" /><Bar className="h-3 w-56" /></div>
      <StatBars />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_330px]">
        <Bar className="h-64 !rounded-xl" />
        <div className="space-y-6 rounded-xl border border-slate-200/70 p-4">{[0, 1, 2, 3].map((i) => <Bar key={i} className={`h-3 ${WIDTHS[i]}`} />)}</div>
      </div>
    </Status>
  );
}

function PageShape({ stats = false }: { stats?: boolean }) {
  return (
    <Status className="mx-auto max-w-[1080px] space-y-6">
      <div className="space-y-2.5"><Bar className="h-5 w-32" /><Bar className="h-3 w-56" /></div>
      {stats && <StatBars />}
      <Panel>
        <div className="flex gap-3 p-4"><Bar className="h-8 w-64" /><Bar className="ml-auto h-8 w-56 max-sm:hidden" /></div>
        <Rows count={6} />
      </Panel>
    </Status>
  );
}

/** Editor soal: bilah aksi, formulir, dan pratinjau. */
export function FormLoading() {
  return (
    <Status className="space-y-4">
      <Panel className="flex items-center justify-between gap-4 px-4 py-2.5">
        <Bar className="h-4 w-40" />
        <Bar className="h-8 w-28" />
      </Panel>
      <div className="grid items-start gap-4 sm:gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Panel className="space-y-4 p-4">
          {["h-8", "h-28", "h-8", "h-8", "h-8", "h-28"].map((height, i) => (
            <span key={i} className="block space-y-2">
              <Bar className="h-2.5 w-24" />
              <Bar className={`${height} w-full !rounded-lg`} />
            </span>
          ))}
        </Panel>
        <Card rows={5} />
      </div>
    </Status>
  );
}

/** Daftar: judul lalu satu tabel. */
export const ListLoading = () => <PageShape />;

/** Seperti `ListLoading`, untuk halaman yang punya kartu angka. */
export const StatsLoading = () => <PageShape stats />;
