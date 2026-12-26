import { OverviewLoading } from "@/components/admin/Loading";

export default function AdminLoading() {
  return (
    <div className="flex min-h-dvh bg-white">
      <div aria-hidden className="hidden w-[232px] shrink-0 border-r border-slate-100 bg-surface lg:block" />
      <div className="min-w-0 flex-1">
        <div aria-hidden className="h-16 border-b border-slate-100" />
        <div className="mx-auto w-full max-w-[1344px] px-4 pt-6 pb-20 sm:px-8 sm:pt-8"><OverviewLoading /></div>
      </div>
    </div>
  );
}
