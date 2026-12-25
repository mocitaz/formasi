import { PageLoading } from "@/components/admin/Loading";

export default function AdminLoading() {
  return (
    <div className="flex min-h-dvh bg-surface">
      <div aria-hidden className="hidden w-[216px] shrink-0 bg-white shadow-[1px_0_0_var(--color-slate-100)] lg:block" />
      <div className="min-w-0 flex-1">
        <div className="mx-auto w-full max-w-[1344px] px-3 pt-[68px] pb-14 sm:px-6"><PageLoading /></div>
      </div>
    </div>
  );
}
