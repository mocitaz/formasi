"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Clock3, Download, Wallet, XCircle } from "lucide-react";
import { UserAvatar } from "@/components/UserAvatar";
import { num, tanggalJam } from "@/lib/format";
import type { OrderTotals } from "@/lib/tryout/orders";
import type { SandboxOrder } from "@/lib/tryout/runtime";
import { Figures } from "./Figures";
import { ORDER_LABEL } from "./labels";
import { Button, buttonClass, callApi, ConfirmDialog, Empty, paginate, Pagination, Panel, SearchInput, Segmented, TD, TH, type Notify } from "./ui";

const PAGE_SIZE = 25;

export function Orders({
  orders,
  totals,
  onChange,
  onRefresh,
  notify,
}: {
  orders: SandboxOrder[];
  totals: OrderTotals;
  onChange: (o: SandboxOrder[], t: OrderTotals) => void;
  onRefresh: () => Promise<void>;
  notify: Notify;
}) {
  const [status, setStatus] = useState<"ALL" | SandboxOrder["status"]>("ALL");
  const [search, setSearch] = useState("");
  const [pageNo, setPageNo] = useState(1);
  const [pending, setPending] = useState<{ order: SandboxOrder; to: "PAID" | "CANCELLED" } | null>(null);
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    return orders.filter(
      (o) =>
        (status === "ALL" || o.status === status) &&
        (!s || [o.orderCode, o.userName, o.userEmail, o.productName].some((v) => v.toLowerCase().includes(s))),
    );
  }, [orders, status, search]);
  const { rows, page, pages } = paginate(filtered, pageNo, PAGE_SIZE);
  const all = Object.values(totals.count).reduce((a, n) => a + n, 0);

  // Pembayaran masuk lewat webhook, jadi ambil kondisi terbaru tiap menu dibuka
  const refresh = useRef(onRefresh);
  useEffect(() => void refresh.current(), []);

  const confirm = async () => {
    if (!pending) return;
    setBusy(true);
    const r = await callApi<{ order: SandboxOrder; totals: OrderTotals }>("/api/admin/orders", "PATCH", {
      orderId: pending.order.id,
      from: pending.order.status,
      status: pending.to,
    });
    setBusy(false);
    if (!r.ok) {
      notify(r.error, "error");
      setPending(null);
      return onRefresh();
    }
    onChange(orders.map((o) => (o.id === r.data.order.id ? r.data.order : o)), r.data.totals);
    notify(`Pesanan ${r.data.order.orderCode} sekarang ${ORDER_LABEL[r.data.order.status].toLowerCase()}.`);
    setPending(null);
  };

  return (
    <div className="space-y-4">
      <Figures
        items={[
          {
            label: "Total Pendapatan",
            value: `Rp${num(totals.revenueIdr)}`,
            note: `${num(totals.count.PAID)} pesanan lunas`,
            icon: Wallet,
            hero: true,
            onClick: () => {
              setStatus("ALL");
              setPageNo(1);
            },
          },
          {
            label: "Menunggu Bayar",
            value: num(totals.count.PENDING),
            note: totals.count.PENDING > 0 ? "perlu dipantau" : "tidak ada pending",
            tone: totals.count.PENDING > 0 ? "crimson" : "neutral",
            icon: Clock3,
            onClick: () => {
              setStatus("PENDING");
              setPageNo(1);
            },
          },
          {
            label: "Pesanan Lunas",
            value: num(totals.count.PAID),
            note: "akses paket aktif",
            tone: "emerald",
            icon: CheckCircle2,
            onClick: () => {
              setStatus("PAID");
              setPageNo(1);
            },
          },
          {
            label: "Batal & Kedaluwarsa",
            value: num(totals.count.CANCELLED + totals.count.EXPIRED),
            note: `${num(totals.count.EXPIRED)} expired · ${num(totals.count.CANCELLED)} batal`,
            icon: XCircle,
            onClick: () => {
              setStatus("EXPIRED");
              setPageNo(1);
            },
          },
        ]}
      />

      <Panel>
        <div className="flex flex-wrap items-center gap-3 border-b border-black/[0.05] p-5">
          <Segmented
            label="Status pesanan"
            value={status}
            onChange={(v) => {
              setStatus(v);
              setPageNo(1);
            }}
            options={[
              { value: "ALL" as const, label: `Semua ${num(all)}` },
              { value: "PENDING" as const, label: `Menunggu ${num(totals.count.PENDING)}` },
              { value: "PAID" as const, label: `Lunas ${num(totals.count.PAID)}` },
              { value: "EXPIRED" as const, label: `Kedaluwarsa ${num(totals.count.EXPIRED)}` },
              { value: "CANCELLED" as const, label: `Dibatalkan ${num(totals.count.CANCELLED)}` },
            ]}
          />
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPageNo(1);
            }}
            placeholder="Cari kode, nama, atau email..."
            className="min-w-56 flex-1"
          />
          <a href="/api/admin/orders/csv" download className={buttonClass("outline")}>
            <Download aria-hidden className="size-3.5" /> Unduh CSV
          </a>
        </div>

        {rows.length === 0 ? (
          <Empty title={orders.length === 0 ? "Belum ada pesanan" : "Tidak ada pesanan yang cocok"} />
        ) : (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[880px] table-fixed text-[13px]">
              <colgroup>
                <col className="w-[18%]" />
                <col className="w-[26%]" />
                <col className="w-[21%]" />
                <col className="w-[12%]" />
                <col className="w-[12%]" />
                <col className="w-[11%]" />
              </colgroup>
              <thead className="border-b border-black/[0.05] bg-[#F8F9FA]">
                <tr>
                  <th className={`${TH} !pl-5`}>Pesanan</th>
                  <th className={TH}>Peserta</th>
                  <th className={TH}>Produk</th>
                  <th className={`${TH} !text-right`}>Nominal</th>
                  <th className={`${TH} !text-center`}>Status</th>
                  <th className={`${TH} !pr-5 !text-right`}>
                    <span className="sr-only">Aksi</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05]">
                {rows.map((o) => (
                  <tr key={o.id} className="transition-colors hover:bg-[#F8F9FA]">
                    <td className={TD}>
                      <p className="font-mono text-[12.5px] font-semibold text-[#0F172A]">{o.orderCode}</p>
                      <p className="mt-0.5 text-[11.5px] whitespace-nowrap text-[#94A3B8]">{tanggalJam(o.createdAt)}</p>
                    </td>
                    <td className={TD}>
                      <div className="flex items-center gap-2.5">
                        <UserAvatar name={o.userName} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[#0F172A]">{o.userName}</p>
                          <p className="truncate text-[11.5px] text-[#64748B]">{o.userEmail}</p>
                        </div>
                      </div>
                    </td>
                    <td className={TD}>
                      <p className="font-medium text-[#0F172A]">{o.productName}</p>
                      <p className="mt-0.5 text-[11.5px] text-[#64748B]">{o.paymentMethod}</p>
                    </td>
                    <td className={`${TD} text-right font-semibold whitespace-nowrap text-[#0F172A] tabular-nums`}>
                      Rp{num(o.amountIdr)}
                    </td>
                    <td className={`${TD} text-center`}>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                          o.status === "PAID"
                            ? "bg-emerald-50 text-emerald-700"
                            : o.status === "PENDING"
                              ? "bg-amber-50 text-amber-800"
                              : o.status === "CANCELLED"
                                ? "bg-[#FEF2F2] text-[#DC2626]"
                                : "bg-[#F4F5F7] text-[#64748B]"
                        }`}
                      >
                        <span
                          className={`size-1.5 rounded-full ${
                            o.status === "PAID"
                              ? "bg-emerald-500"
                              : o.status === "PENDING"
                                ? "bg-amber-500"
                                : o.status === "CANCELLED"
                                  ? "bg-[#DC2626]"
                                  : "bg-[#94A3B8]"
                          }`}
                        />
                        {ORDER_LABEL[o.status]}
                      </span>
                    </td>
                    <td className={`${TD} text-right`}>
                      {o.status === "PENDING" && (
                        <div className="inline-flex gap-1.5">
                          <Button size="sm" variant="ghost" onClick={() => setPending({ order: o, to: "CANCELLED" })}>
                            Batalkan
                          </Button>
                          <Button size="sm" variant="dark" onClick={() => setPending({ order: o, to: "PAID" })}>
                            Tandai Lunas
                          </Button>
                        </div>
                      )}
                      {o.status === "PAID" && (
                        <Button size="sm" variant="ghost" onClick={() => setPending({ order: o, to: "CANCELLED" })}>
                          Batalkan
                        </Button>
                      )}
                      {(o.status === "CANCELLED" || o.status === "EXPIRED") && (
                        <Button size="sm" variant="ghost" onClick={() => setPending({ order: o, to: "PAID" })}>
                          Tandai Lunas
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} pages={pages} total={filtered.length} size={PAGE_SIZE} unit="pesanan" onPage={setPageNo} />
      </Panel>

      {all > orders.length && (
        <p className="px-1 text-[12.5px] text-[#64748B]">
          Jumlah di atas menghitung semua pesanan. Tabel dan pencarian memuat {num(orders.length)} pesanan terbaru; unduh CSV untuk data lengkap.
        </p>
      )}

      {pending && (
        <ConfirmDialog
          title={pending.to === "PAID" ? "Tandai pesanan lunas?" : "Batalkan pesanan?"}
          confirmLabel={pending.to === "PAID" ? "Tandai lunas" : "Batalkan pesanan"}
          danger={pending.to === "CANCELLED"}
          busy={busy}
          onConfirm={() => void confirm()}
          onClose={() => setPending(null)}
        >
          <p className="font-medium text-[#0F172A]">
            {pending.order.userName} · {pending.order.productName} · Rp{num(pending.order.amountIdr)}
          </p>
          <p className="mt-2">
            {pending.to === "PAID"
              ? "Akses paket langsung aktif untuk peserta ini. Pastikan dananya sudah diterima."
              : pending.order.status === "PAID"
                ? "Akses dari pesanan ini langsung dicabut dan masa aktif pembelian lain dihitung ulang. Uang tidak dikembalikan otomatis, jadi proses pengembalian dananya di BorderPay."
                : "Peserta perlu membuat pesanan baru kalau masih ingin membeli."}
          </p>
        </ConfirmDialog>
      )}
    </div>
  );
}
