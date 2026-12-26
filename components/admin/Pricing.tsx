"use client";

import { useState } from "react";
import { ExternalLink, Pencil } from "lucide-react";
import { PaymentBrandLogo } from "@/components/PaymentLogos";
import { num, tanggalJam } from "@/lib/format";
import type { PaymentProviderName } from "@/lib/payment/adapter";
import type { AdminProduct } from "@/lib/tryout/bank";
import { effectiveProduct, promoActive } from "@/lib/tryout/promo";
import { heroPrimary, PageHero } from "./PageHero";
import { ProductHistory } from "./History";
import { Button, callApi, Dialog, Empty, Field, Input, Panel, PanelHeader, Switch, type Notify, ConfirmDialog, EMPTY_PROOF, ProofFields, proofReady } from "./ui";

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

  const [now] = useState(() => Date.now());
  const [editing, setEditing] = useState<AdminProduct | null>(null);
  const running = products.filter((p) => promoActive(p, now)).length;
  const gateway = provider === "borderpay" ? (live ? "Live" : "Uji coba") : provider === "sandbox" ? "Simulasi" : provider;
  const cheapest = products.filter((p) => p.isActive).map((p) => effectiveProduct(p, now).priceIdr).sort((x, y) => x - y)[0];

  return (
    <div className="space-y-4 sm:space-y-5">
      <PageHero
        eyebrow="Harga dan pembayaran"
        title={cheapest === undefined ? "Belum ada paket yang dijual" : `${num(activeProducts)} paket dijual`}
        detail={cheapest === undefined ? "Aktifkan paket supaya bisa dibeli peserta." : `Mulai Rp${num(cheapest)}.${running ? ` ${num(running)} harga promo sedang berjalan.` : ""}`}
        art="cpns-duo-banner"
        actions={<a href="/paket" target="_blank" className={heroPrimary}><ExternalLink aria-hidden className="size-4" /> Lihat halaman paket</a>}
        stats={[
          { label: "Paket dijual", value: num(activeProducts), note: `dari ${num(products.length)} paket` },
          { label: "Promo berjalan", value: num(running), note: running ? "berakhir sendiri" : "tidak ada" },
          { label: "Metode bayar", value: num(enabledMethods), note: `dari ${num(methods.length)} kanal` },
          { label: "Gateway", value: gateway, note: provider === "borderpay" ? "BorderPay" : "tanpa uang sungguhan", warn: !isLive },
        ]}
      />

      <ul className="grid items-stretch gap-4 sm:gap-5 lg:grid-cols-3">
        {products.map((p) => {
          const shown = effectiveProduct(p, now);
          const promo = promoActive(p, now);
          const strike = shown.strikePriceIdr ?? 0;
          const off = strike > shown.priceIdr ? Math.round((1 - shown.priceIdr / strike) * 100) : 0;
          const upcoming = !promo && p.promoPriceIdr && p.promoEndsAt && Date.parse(p.promoEndsAt) > now;
          return (
            <li key={p.id} className={`flex flex-col overflow-hidden rounded-[20px] bg-white shadow-[0_3px_18px_#401a2008] ${p.isActive ? "" : "opacity-70"}`}>
              <div className="relative overflow-hidden bg-maroon-800 p-5 text-white">
                <div aria-hidden className="absolute inset-y-0 right-0 w-[44%] bg-maroon-600 [clip-path:polygon(34%_0,100%_0,100%_100%,0_100%)]" />
                <div className="relative">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="truncate text-[15px] font-bold">{p.name}</h2>
                    <span className="shrink-0 rounded-full bg-black/25 px-2.5 py-0.5 text-[11px] font-semibold">{p.isActive ? "Dijual" : "Nonaktif"}</span>
                  </div>
                  <p className="mt-3 text-[30px] leading-none font-bold tracking-[-0.04em] tabular-nums">Rp{num(shown.priceIdr)}</p>
                  <p className="mt-1.5 min-h-4 text-xs text-maroon-100 tabular-nums">{off > 0 && <><del>Rp{num(strike)}</del> · hemat {off}%</>}</p>
                </div>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-slate-100 text-center">
                  {[["Masa akses", `${num(p.durationDays)} hari`], ["Per hari", `Rp${num(Math.round(shown.priceIdr / Math.max(1, p.durationDays)))}`]].map(([k, v]) => (
                    <div key={k} className="bg-surface py-2.5">
                      <dd className="text-[14px] font-semibold text-slate-900 tabular-nums">{v}</dd>
                      <dt className="text-[11px] text-slate-500">{k}</dt>
                    </div>
                  ))}
                </dl>
                <p className={`mt-3 rounded-xl px-3 py-2 text-[12px] ${promo ? "bg-emerald-50 font-medium text-emerald-800" : upcoming ? "bg-amber-50 text-amber-900" : "bg-surface text-slate-500"}`}>
                  {promo ? `Promo sampai ${tanggalJam(p.promoEndsAt)}` : upcoming ? `Promo Rp${num(p.promoPriceIdr!)} mulai ${tanggalJam(p.promoStartsAt)}` : "Tidak ada promo terjadwal"}
                </p>
                <p className="mt-3 mb-4 line-clamp-3 text-[12.5px] leading-5 text-slate-500">{p.description}</p>
                <Button className="mt-auto w-full justify-center" onClick={() => setEditing(p)}><Pencil aria-hidden className="size-3.5" /> Ubah harga</Button>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="grid items-stretch gap-4 sm:gap-5 lg:grid-cols-3">
        {GROUPS.map((g) => {
          const items = methods.filter((m) => m.group === g.id);
          return (
            <Panel key={g.id} className="flex flex-col">
              <PanelHeader title={g.title} desc={`${num(items.filter((m) => m.gatewayEnabled && m.adminEnabled).length)} dari ${num(items.length)} tampil di checkout`} />
              {items.length === 0 ? <Empty title="Tidak tersedia" /> : (
                <ul className="flex-1 divide-y divide-black/[0.05]">
                  {items.map((m) => (
                    <li key={m.code} className="flex items-center gap-3 px-5 py-3">
                      <PaymentBrandLogo code={m.code} className="h-6 w-[52px] shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium text-slate-900" title={m.label}>{m.label}</p>
                        {!m.gatewayEnabled && <p className="text-[11.5px] text-slate-400">Nonaktif di BorderPay</p>}
                      </div>
                      <Switch label={`Tampilkan ${m.label} di checkout`} checked={m.gatewayEnabled && m.adminEnabled} disabled={!m.gatewayEnabled || busyCode === m.code} onChange={(v) => void toggle(m, v)} />
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          );
        })}
      </div>

      {editing && (
        <Dialog title={`Ubah ${editing.name}`} width="max-w-2xl" onClose={() => setEditing(null)}>
          <ProductForm key={editing.id} product={editing} notify={notify}
            onSaved={(saved) => { onProducts(products.map((x) => (x.id === saved.id ? saved : x))); setEditing(null); }} />
        </Dialog>
      )}
    </div>
  );
}

/** Input datetime-local dibaca dan ditulis sebagai WIB. */
const toWib = (iso?: string | null) => (iso ? new Date(Date.parse(iso) + 7 * 3600_000).toISOString().slice(0, 16) : "");
const fromWib = (value: string) => (value ? `${value}:00+07:00` : null);

function ProductForm({ product, onSaved, notify }: { product: AdminProduct; onSaved: (p: AdminProduct) => void; notify: Notify }) {
  const [price, setPrice] = useState(String(product.priceIdr));
  const [strike, setStrike] = useState(String(product.strikePriceIdr ?? 0));
  const [days, setDays] = useState(String(product.durationDays));
  const [active, setActive] = useState(product.isActive);
  const [busy, setBusy] = useState(false);
  const [promo, setPromo] = useState(String(product.promoPriceIdr ?? 0));
  const [promoFrom, setPromoFrom] = useState(toWib(product.promoStartsAt));
  const [promoUntil, setPromoUntil] = useState(toWib(product.promoEndsAt));

  const next = { priceIdr: Number(price), strikePriceIdr: Number(strike || 0), durationDays: Number(days), isActive: active,
    promoPriceIdr: Number(promo || 0), promoStartsAt: fromWib(promoFrom), promoEndsAt: fromWib(promoUntil) };
  const promoDirty = next.promoPriceIdr !== (product.promoPriceIdr ?? 0) || promoFrom !== toWib(product.promoStartsAt) || promoUntil !== toWib(product.promoEndsAt);
  const shown = effectiveProduct({ ...product, ...next });
  const dirty = promoDirty ||
    next.priceIdr !== product.priceIdr || next.strikePriceIdr !== (product.strikePriceIdr ?? 0) || next.durationDays !== product.durationDays || active !== product.isActive;
  const discount = next.strikePriceIdr > next.priceIdr ? Math.round((1 - next.priceIdr / next.strikePriceIdr) * 100) : 0;

  const [history, setHistory] = useState(false);
  const fill = (p: AdminProduct) => {
    setPrice(String(p.priceIdr));
    setStrike(String(p.strikePriceIdr ?? 0));
    setDays(String(p.durationDays));
    setActive(p.isActive);
    setPromo(String(p.promoPriceIdr ?? 0));
    setPromoFrom(toWib(p.promoStartsAt));
    setPromoUntil(toWib(p.promoEndsAt));
    setHistory(false);
  };

  const [asking, setAsking] = useState(false);
  const [proof, setProof] = useState(EMPTY_PROOF);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setAsking(true);
  };
  const save = async () => {
    setBusy(true);
    const r = await callApi<{ product: AdminProduct }>("/api/admin/pricing", "PATCH", { type: "product", id: product.id, ...next, ...proof });
    setBusy(false);
    setProof((p) => ({ ...p, password: "" }));
    if (!r.ok) return notify(r.error, "error");
    setAsking(false);
    setProof(EMPTY_PROOF);
    onSaved(r.data.product);
    notify(`${product.name} disimpan.`);
  };

  return (
    <form onSubmit={submit}>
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
      <div className="mt-3.5 grid gap-3.5 sm:grid-cols-3">
        <Field label="Harga promo (Rp)" hint="0 bila tidak ada promo">
          <Input type="number" min={0} step={1} value={promo} onChange={(e) => setPromo(e.target.value)} className="tabular-nums" />
        </Field>
        <Field label="Promo mulai (WIB)" hint="Kosong: langsung">
          <Input type="datetime-local" value={promoFrom} onChange={(e) => setPromoFrom(e.target.value)} />
        </Field>
        <Field label="Promo sampai (WIB)">
          <Input type="datetime-local" required={next.promoPriceIdr > 0} value={promoUntil} min={promoFrom} onChange={(e) => setPromoUntil(e.target.value)} />
        </Field>
      </div>
      <div className="mt-4 max-w-[260px] overflow-hidden rounded-2xl border border-black/[0.08]">
        <p className="bg-slate-50 px-3 py-1.5 text-[11px] text-slate-500">Tampilan peserta saat ini</p>
        <div className="bg-maroon-800 p-4 text-white">
          <p className="text-[14px] font-bold">{product.name}</p>
          <p className="text-xs text-maroon-100">Akses {next.durationDays} hari</p>
          <p className="mt-2 text-[24px] leading-none font-bold tabular-nums">Rp{num(shown.priceIdr)}</p>
          {(shown.strikePriceIdr ?? 0) > shown.priceIdr && (
            <p className="mt-1 text-xs text-maroon-100 tabular-nums">
              <del>Rp{num(shown.strikePriceIdr!)}</del> · hemat {Math.round((1 - shown.priceIdr / shown.strikePriceIdr!) * 100)}%
            </p>
          )}
        </div>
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
      {asking && (
        <ConfirmDialog title={`Simpan harga ${product.name}?`} confirmLabel="Simpan" busy={busy} disabled={!proofReady(proof)}
          onClose={() => { setAsking(false); setProof(EMPTY_PROOF); }} onConfirm={() => void save()}>
          Berlaku untuk pesanan berikutnya: <strong className="text-ink">Rp{num(next.priceIdr)}</strong>, {next.durationDays} hari, {next.isActive ? "dijual" : "tidak dijual"}.
          {next.promoPriceIdr > 0 && <> Promo <b>Rp{num(next.promoPriceIdr)}</b> sampai {promoUntil.replace("T", " ")} WIB.</>}
          <ProofFields value={proof} onChange={setProof} />
        </ConfirmDialog>
      )}
    </form>
  );
}
