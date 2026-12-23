"use client";

import { useState } from "react";
import { CreditCard, PackageCheck, ShieldCheck } from "lucide-react";
import { PaymentBrandLogo } from "@/components/PaymentLogos";
import { num } from "@/lib/format";
import type { PaymentProviderName } from "@/lib/payment/adapter";
import type { AdminProduct } from "@/lib/tryout/bank";
import { Figures } from "./Figures";
import { ProductHistory } from "./History";
import { Badge, Button, callApi, Field, Input, Panel, PanelHeader, Switch, type Notify } from "./ui";

export type GatewayMethod = { code: string; label: string; group: "qris" | "va" | "ewallet"; gatewayEnabled: boolean; adminEnabled: boolean };

const GROUPS = [
  { id: "qris", title: "QRIS" },
  { id: "va", title: "Virtual Account" },
  { id: "ewallet", title: "Dompet Digital" },
] as const;

export function Pricing({
  products,
  methods,
  provider,
  live,
  onProducts,
  onMethods,
  notify,
}: {
  products: AdminProduct[];
  methods: GatewayMethod[];
  provider: PaymentProviderName;
  live: boolean;
  onProducts: (p: AdminProduct[]) => void;
  onMethods: (m: GatewayMethod[]) => void;
  notify: Notify;
}) {
  const [busyCode, setBusyCode] = useState<string | null>(null);
  const isLive = provider === "borderpay" && live;
  const activeProducts = products.filter((p) => p.isActive).length;
  const enabledMethods = methods.filter((m) => m.gatewayEnabled && m.adminEnabled).length;

  const toggle = async (m: GatewayMethod, enabled: boolean) => {
    setBusyCode(m.code);
    const r = await callApi("/api/admin/pricing", "PATCH", { type: "payment_method", code: m.code, label: m.label, enabled });
    setBusyCode(null);
    if (!r.ok) return notify(r.error, "error");
    onMethods(methods.map((x) => (x.code === m.code ? { ...x, adminEnabled: enabled } : x)));
    notify(`${m.label} ${enabled ? "tampil" : "disembunyikan"} di checkout.`);
  };

  return (
    <div className="space-y-4">
      <Figures
        items={[
          {
            label: "Produk Aktif Dijual",
            value: num(activeProducts),
            note: `dari ${num(products.length)} paket produk`,
            icon: PackageCheck,
            hero: true,
          },
          {
            label: "Metode Bayar Aktif",
            value: num(enabledMethods),
            note: `dari ${num(methods.length)} kanal checkout`,
            tone: "emerald",
            icon: CreditCard,
          },
          {
            label: "Gateway Pembayaran",
            value: provider === "borderpay" ? (live ? "Live" : "Uji Coba") : provider === "sandbox" ? "Simulasi" : provider,
            note: provider === "borderpay" ? "BorderPay terhubung" : "mode lokal / simulasi",
            tone: isLive ? "emerald" : "neutral",
            icon: ShieldCheck,
          },
        ]}
      />

      <div className="grid items-stretch gap-4 xl:grid-cols-[1.35fr_1fr]">
        <Panel>
          <PanelHeader title="Daftar Produk & Harga" desc="Perubahan harga langsung berlaku untuk pesanan berikutnya." />
          <div className="divide-y divide-black/[0.05]">
            {products.map((p) => (
              <ProductForm
                key={p.id}
                product={p}
                onSaved={(saved) => onProducts(products.map((x) => (x.id === saved.id ? saved : x)))}
                notify={notify}
              />
            ))}
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            title="Metode Pembayaran"
            desc={`${enabledMethods} dari ${methods.length} kanal tampil di checkout.`}
            action={
              <Badge tone={isLive ? "green" : "amber"}>
                {provider === "borderpay" ? (live ? "BorderPay Live" : "BorderPay Uji Coba") : provider === "sandbox" ? "Simulasi" : provider}
              </Badge>
            }
          />
          {GROUPS.map((g) => {
            const items = methods.filter((m) => m.group === g.id);
            if (items.length === 0) return null;
            return (
              <div key={g.id} className="border-b border-black/[0.05] last:border-b-0">
                <h3 className="px-5 pt-4 pb-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400 sm:px-6">
                  {g.title}
                </h3>
                <ul className="pb-2.5">
                  {items.map((m) => (
                    <li
                      key={m.code}
                      className="flex items-center justify-between gap-3 px-5 py-2.5 transition-colors hover:bg-slate-50 sm:px-6"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <PaymentBrandLogo code={m.code} className="h-6 w-[56px] shrink-0" />
                        <div className="min-w-0">
                          <p className="[overflow-wrap:anywhere] text-[13px] font-medium text-slate-900">{m.label}</p>
                          {!m.gatewayEnabled && <p className="text-[11.5px] text-slate-400">Nonaktif di akun BorderPay</p>}
                        </div>
                      </div>
                      <Switch
                        label={`Tampilkan ${m.label} di checkout`}
                        checked={m.gatewayEnabled && m.adminEnabled}
                        disabled={!m.gatewayEnabled || busyCode === m.code}
                        onChange={(v) => void toggle(m, v)}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </Panel>
      </div>
    </div>
  );
}

function ProductForm({ product, onSaved, notify }: { product: AdminProduct; onSaved: (p: AdminProduct) => void; notify: Notify }) {
  const [price, setPrice] = useState(String(product.priceIdr));
  const [strike, setStrike] = useState(String(product.strikePriceIdr ?? 0));
  const [days, setDays] = useState(String(product.durationDays));
  const [active, setActive] = useState(product.isActive);
  const [busy, setBusy] = useState(false);

  const next = { priceIdr: Number(price), strikePriceIdr: Number(strike || 0), durationDays: Number(days), isActive: active };
  const dirty =
    next.priceIdr !== product.priceIdr || next.strikePriceIdr !== (product.strikePriceIdr ?? 0) || next.durationDays !== product.durationDays || active !== product.isActive;
  const discount = next.strikePriceIdr > next.priceIdr ? Math.round((1 - next.priceIdr / next.strikePriceIdr) * 100) : 0;

  const [history, setHistory] = useState(false);
  const fill = (p: AdminProduct) => {
    setPrice(String(p.priceIdr));
    setStrike(String(p.strikePriceIdr ?? 0));
    setDays(String(p.durationDays));
    setActive(p.isActive);
    setHistory(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const r = await callApi<{ product: AdminProduct }>("/api/admin/pricing", "PATCH", { type: "product", id: product.id, ...next });
    setBusy(false);
    if (!r.ok) return notify(r.error, "error");
    onSaved(r.data.product);
    notify(`${product.name} disimpan.`);
  };

  return (
    <form onSubmit={(e) => void submit(e)} className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[14.5px] font-semibold text-slate-900">{product.name}</h3>
            {discount > 0 && (
              <span className="rounded-full bg-maroon-50 px-2.5 py-0.5 text-[11px] font-semibold text-maroon-600">
                Hemat {discount}%
              </span>
            )}
          </div>
          <p className="mt-1 text-[12.5px] text-slate-500">{product.description}</p>
        </div>
        <span className="flex shrink-0 items-center gap-2.5 rounded-full bg-slate-50 px-3 py-1.5 text-[12px] font-medium text-slate-600">
          {active ? "Dijual" : "Nonaktif"}
          <Switch label={`Jual ${product.name}`} checked={active} onChange={setActive} />
        </span>
      </div>
      <div className="mt-4 grid gap-3.5 sm:grid-cols-3">
        <Field label="Harga (Rp)" hint={price && `Rp${num(next.priceIdr)}`}>
          <Input type="number" required min={0} step={1} value={price} onChange={(e) => setPrice(e.target.value)} className="tabular-nums" />
        </Field>
        <Field label="Harga coret (Rp)" hint="0 bila tidak dipakai">
          <Input type="number" min={0} step={1} value={strike} onChange={(e) => setStrike(e.target.value)} className="tabular-nums" />
        </Field>
        <Field label="Masa aktif (hari)">
          <Input type="number" required min={1} max={1095} step={1} value={days} onChange={(e) => setDays(e.target.value)} className="tabular-nums" />
        </Field>
      </div>
      <div className="mt-4 flex items-center gap-2">
        <Button type="submit" variant="dark" size="sm" disabled={!dirty || busy}>
          {busy ? "Menyimpan…" : "Simpan Perubahan"}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setHistory(true)}>
          Riwayat Harga
        </Button>
      </div>
      {history && <ProductHistory product={product} onUse={fill} onClose={() => setHistory(false)} />}
    </form>
  );
}
