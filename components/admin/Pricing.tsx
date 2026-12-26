"use client";

import { useState } from "react";
import { CreditCard, Package, PlugZap, Tag } from "lucide-react";
import { PaymentBrandLogo } from "@/components/PaymentLogos";
import { num, tanggalJam } from "@/lib/format";
import type { PaymentProviderName } from "@/lib/payment/adapter";
import type { AdminProduct } from "@/lib/tryout/bank";
import { effectiveProduct, promoActive } from "@/lib/tryout/promo";
import { card, PageHeader, StatCards, StatusText } from "./page";
import { ProductHistory } from "./History";
import { Button, buttonClass, callApi, Dialog, Empty, Field, Input, Panel, Segmented, Switch, type Notify, ConfirmDialog, EMPTY_PROOF, ProofFields, proofReady } from "./ui";

export type GatewayMethod = { code: string; label: string; group: "qris" | "va" | "ewallet"; gatewayEnabled: boolean; adminEnabled: boolean };

const GROUPS = [
  { id: "qris", title: "QRIS" },
  { id: "va", title: "Virtual account" },
  { id: "ewallet", title: "Dompet digital" },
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
  const [group, setGroup] = useState<GatewayMethod["group"]>("va");
  const shownMethods = methods.filter((m) => m.group === group);
  const running = products.filter((p) => promoActive(p, now)).length;
  const gateway = provider === "borderpay" ? (live ? "Live" : "Uji coba") : provider === "sandbox" ? "Simulasi" : provider;
  const cheapest = products.filter((p) => p.isActive).map((p) => effectiveProduct(p, now).priceIdr).sort((x, y) => x - y)[0];

  return (
    <div className="mx-auto max-w-[1160px] space-y-5">
      <PageHeader title="Harga dan pembayaran" desc={cheapest === undefined ? "Belum ada paket yang dijual." : `${num(activeProducts)} paket dijual, mulai Rp${num(cheapest)}`}>
        <a href="/paket" target="_blank" className={buttonClass("outline")}>Lihat halaman paket</a>
      </PageHeader>

      <StatCards items={[
        { label: "Paket dijual", value: num(activeProducts), note: `dari ${num(products.length)} paket`, icon: Package, tone: "blue" },
        { label: "Promo berjalan", value: num(running), note: running ? "berakhir sendiri" : "tidak ada", icon: Tag, tone: "amber" },
        { label: "Metode bayar", value: num(enabledMethods), note: `dari ${num(methods.length)} kanal`, icon: CreditCard, tone: "violet" },
        { label: "Gateway", value: gateway, note: provider === "borderpay" ? "BorderPay" : "tanpa uang sungguhan", icon: PlugZap, tone: isLive ? "green" : "red" },
      ]} />

      <ul className="grid items-stretch gap-3 sm:gap-4 lg:grid-cols-3">
        {products.map((p) => {
          const shown = effectiveProduct(p, now);
          const promo = promoActive(p, now);
          const strike = shown.strikePriceIdr ?? 0;
          const off = strike > shown.priceIdr ? Math.round((1 - shown.priceIdr / strike) * 100) : 0;
          const upcoming = !promo && p.promoPriceIdr && p.promoEndsAt && Date.parse(p.promoEndsAt) > now;
          return (
            <li key={p.id} className={`${card} flex flex-col p-5`}>
              <div className="flex items-center justify-between gap-3 text-[12.5px]">
                <h2 className="truncate text-[14px] font-semibold text-slate-900">{p.name}</h2>
                <StatusText tone={p.isActive ? "green" : "slate"}>{p.isActive ? "Dijual" : "Nonaktif"}</StatusText>
              </div>
              <p className="mt-4 flex flex-wrap items-baseline gap-x-2.5 gap-y-1 tabular-nums">
                <b className="text-[26px] leading-none font-semibold tracking-[-0.03em] text-slate-900">Rp{num(shown.priceIdr)}</b>
                {off > 0 && <span className="text-[12.5px] text-slate-400"><del>Rp{num(strike)}</del> · hemat {off}%</span>}
              </p>
              <p className="mt-2.5 text-[12.5px] text-slate-500 tabular-nums">{num(p.durationDays)} hari akses · Rp{num(Math.round(shown.priceIdr / Math.max(1, p.durationDays)))} per hari</p>
              {(promo || upcoming) && <p className={`mt-1 text-[12.5px] ${promo ? "text-emerald-700" : "text-amber-700"}`}>{promo ? `Promo sampai ${tanggalJam(p.promoEndsAt)}` : `Promo Rp${num(p.promoPriceIdr!)} mulai ${tanggalJam(p.promoStartsAt)}`}</p>}
              <p className="mt-3 mb-5 line-clamp-3 text-[12.5px] leading-5 text-slate-400">{p.description}</p>
              <Button className="mt-auto w-full" onClick={() => setEditing(p)}>Ubah harga</Button>
            </li>
          );
        })}
      </ul>

      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 pb-2 sm:p-5 sm:pb-2">
          <Segmented label="Metode bayar" value={group} onChange={setGroup} options={GROUPS.map((g) => ({ value: g.id, label: g.title }))} />
          <span className="text-[12.5px] text-slate-400 tabular-nums">{num(shownMethods.filter((m) => m.gatewayEnabled && m.adminEnabled).length)} dari {num(shownMethods.length)} tampil di checkout</span>
        </div>
        {shownMethods.length === 0 ? <Empty title="Tidak tersedia" /> : (
          <ul className="grid gap-x-12 px-5 pb-4 sm:px-6 md:grid-cols-2">
            {shownMethods.map((m) => (
              <li key={m.code} className="flex items-center gap-3 border-b border-slate-100 py-3">
                <PaymentBrandLogo code={m.code} className="h-6 w-[52px] shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] text-slate-900" title={m.label}>{m.label}</p>
                  {!m.gatewayEnabled && <p className="text-[12px] text-slate-400">Nonaktif di BorderPay</p>}
                </div>
                <Switch label={`Tampilkan ${m.label} di checkout`} checked={m.gatewayEnabled && m.adminEnabled} disabled={!m.gatewayEnabled || busyCode === m.code} onChange={(v) => void toggle(m, v)} />
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {editing && (
        <ProductForm key={editing.id} product={editing} notify={notify} onClose={() => setEditing(null)}
          onSaved={(saved) => { onProducts(products.map((x) => (x.id === saved.id ? saved : x))); setEditing(null); }} />
      )}
    </div>
  );
}

/** Input datetime-local dibaca dan ditulis sebagai WIB. */
const toWib = (iso?: string | null) => (iso ? new Date(Date.parse(iso) + 7 * 3600_000).toISOString().slice(0, 16) : "");
const fromWib = (value: string) => (value ? `${value}:00+07:00` : null);

function ProductForm({ product, onClose, onSaved, notify }: { product: AdminProduct; onClose: () => void; onSaved: (p: AdminProduct) => void; notify: Notify }) {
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
    <Dialog
      title={`Ubah ${product.name}`}
      width="max-w-2xl"
      onClose={() => !busy && onClose()}
      footer={
        <>
          <Button variant="ghost" className="mr-auto" onClick={() => setHistory(true)}>Riwayat harga</Button>
          <Button disabled={busy} onClick={onClose}>Batal</Button>
          <Button type="submit" form="form-harga" variant="primary" disabled={!dirty || busy}>{busy ? "Menyimpan…" : "Simpan"}</Button>
        </>
      }
    >
    <form id="form-harga" onSubmit={submit}>
      <div className="flex items-center justify-between gap-6 text-[13px]">
        <p className="text-slate-500">{product.description}</p>
        <span className="flex shrink-0 items-center gap-2.5 text-slate-600">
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
      <p className="mt-5 rounded-xl bg-surface px-4 py-3 text-[13px] text-slate-600 tabular-nums">
        Peserta melihat <b className="font-semibold text-slate-900">Rp{num(shown.priceIdr)}</b>
        {(shown.strikePriceIdr ?? 0) > shown.priceIdr && <> dari <del>Rp{num(shown.strikePriceIdr!)}</del>, hemat {Math.round((1 - shown.priceIdr / shown.strikePriceIdr!) * 100)}%</>}
        , akses {next.durationDays} hari.
      </p>
    </form>
      {history && <ProductHistory product={product} onUse={fill} onClose={() => setHistory(false)} />}
      {asking && (
        <ConfirmDialog title={`Simpan harga ${product.name}?`} confirmLabel="Simpan" busy={busy} disabled={!proofReady(proof)}
          onClose={() => { setAsking(false); setProof(EMPTY_PROOF); }} onConfirm={() => void save()}>
          Berlaku untuk pesanan berikutnya: <strong className="text-ink">Rp{num(next.priceIdr)}</strong>, {next.durationDays} hari, {next.isActive ? "dijual" : "tidak dijual"}.
          {next.promoPriceIdr > 0 && <> Promo <b>Rp{num(next.promoPriceIdr)}</b> sampai {promoUntil.replace("T", " ")} WIB.</>}
          <ProofFields value={proof} onChange={setProof} />
        </ConfirmDialog>
      )}
    </Dialog>
  );
}
