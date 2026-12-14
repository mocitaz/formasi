"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Download } from "lucide-react";
import { num, tanggalJam } from "@/lib/format";
import type { OrderTotals } from "@/lib/tryout/orders";
import type { SandboxOrder } from "@/lib/tryout/runtime";
import { ORDER_LABEL, ORDER_TONE } from "./labels";
import { Badge, Button, buttonClass, callApi, ConfirmDialog, Empty, paginate, Pagination, Panel, SearchInput, Segmented, TD, TH, type Notify } from "./ui";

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
    <>
      <Panel>
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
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
            placeholder="Cari kode, nama, atau email"
            className="min-w-56 flex-1"
          />
          <a href="/api/admin/orders/csv" download className={buttonClass("outline")}>
            <Download aria-hidden className="size-4" /> Unduh CSV
          </a>
        </div>
        {rows.length === 0 ? (
          <Empty title={orders.length === 0 ? "Belum ada pesanan" : "Tidak ada pesanan yang cocok"} />
        ) : (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[880px] text-[13.5px]">
              <thead className="border-b border-line bg-surface">
                <tr>
                  <th className={TH}>Pesanan</th>
                  <th className={TH}>Peserta</th>
                  <th className={TH}>Produk</th>
                  <th className={`${TH} !text-right`}>Nominal</th>
                  <th className={TH}>Status</th>
                  <th className={TH}>
                    <span className="sr-only">Aksi</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((o) => (
                  <tr key={o.id} className="hover:bg-surface">
                    <td className={TD}>
                      <p className="num text-[13px] text-ink">{o.orderCode}</p>
                      <p className="text-xs whitespace-nowrap text-muted">{tanggalJam(o.createdAt)}</p>
                    </td>
                    <td className={TD}>
                      <p className="text-ink">{o.userName}</p>
                      <p className="text-xs text-muted">{o.userEmail}</p>
                    </td>
                    <td className={TD}>
                      <p className="text-ink">{o.productName}</p>
                      <p className="text-xs text-muted">{o.paymentMethod}</p>
                    </td>
                    <td className={`${TD} text-right whitespace-nowrap text-ink tabular-nums`}>Rp{num(o.amountIdr)}</td>
                    <td className={TD}>
                      <Badge tone={ORDER_TONE[o.status]}>{ORDER_LABEL[o.status]}</Badge>
                    </td>
                    <td className={`${TD} text-right`}>
                      {o.status === "PENDING" && (
                        <div className="inline-flex gap-2">
                          <Button size="sm" variant="ghost" onClick={() => setPending({ order: o, to: "CANCELLED" })}>
                            Batalkan
                          </Button>
                          <Button size="sm" onClick={() => setPending({ order: o, to: "PAID" })}>
                            Tandai lunas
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
                          Tandai lunas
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
        <p className="mt-3 px-1 text-[13px] text-muted">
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
          <p className="text-ink">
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
    </>
  );
}
