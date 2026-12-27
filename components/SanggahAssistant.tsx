"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Dropdown, DropdownOption } from "@/components/Dropdown";
import { ALASAN_TMS, susunSanggah } from "@/lib/sanggah";

const INPUT =
  "mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-[14px] font-normal text-ink placeholder:text-slate-400 focus:border-maroon-600 focus:outline-none";

export function SanggahAssistant() {
  const [alasanId, setAlasanId] = useState("");
  const [benar, setBenar] = useState<boolean | null>(null);
  const [data, setData] = useState({ alasanPanitia: "", jabatan: "", instansi: "", dokumen: "" });
  const [salin, setSalin] = useState<"" | "ok" | "gagal">("");
  const alasan = ALASAN_TMS.find((a) => a.id === alasanId);
  const draf = susunSanggah({ alasanId, ...data });

  const field = (k: keyof typeof data, label: string, placeholder: string) => (
    <label className="block text-[13px] font-medium text-ink">
      {label}
      <input
        className={INPUT}
        value={data[k]}
        maxLength={300}
        placeholder={placeholder}
        onChange={(e) => { setData({ ...data, [k]: e.target.value }); setSalin(""); }}
      />
    </label>
  );

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-8">
      <h2 className="text-[17px] font-semibold tracking-tight text-ink">Susun kalimat sanggah</h2>
      <p className="mt-1 text-[13px] text-slate-500">Isianmu hanya diproses di perangkat ini, tidak dikirim ke server.</p>

      <div className="mt-6 max-w-xl">
        <p className="mb-1.5 text-[13px] font-medium text-ink">Alasan TMS dari panitia</p>
        <Dropdown variant="field" title="Pilih yang paling mendekati" value={alasan?.label ?? null}>
          {(close) => (
            <ul role="listbox" aria-label="Alasan TMS">
              {ALASAN_TMS.map((a) => (
                <DropdownOption key={a.id} selected={a.id === alasanId}
                  onSelect={() => { setAlasanId(a.id); setBenar(null); setSalin(""); close(); }}>
                  {a.label}
                </DropdownOption>
              ))}
            </ul>
          )}
        </Dropdown>
      </div>

      {alasan && (
        <div className="mt-8 border-t border-slate-100 pt-8">
          <h3 className="text-[14.5px] font-semibold text-ink">Cocokkan berkas yang sudah kamu unggah</h3>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[14px] leading-relaxed text-slate-600 marker:text-slate-300">
            {alasan.cek.map((c) => <li key={c} className="pl-1">{c}</li>)}
          </ul>
          <fieldset className="mt-6">
            <legend className="text-[14px] font-medium text-ink">{alasan.syarat}. Sudah sesuai?</legend>
            <div className="mt-3 flex flex-wrap gap-2.5">
              {[true, false].map((v) => (
                <label key={String(v)}
                  className={`inline-flex h-11 cursor-pointer items-center rounded-full border px-5 text-[13.5px] font-medium transition-colors has-focus-visible:ring-2 has-focus-visible:ring-maroon-600/30 ${
                    benar === v ? "border-maroon-600 bg-maroon-50 text-maroon-700" : "border-slate-200 text-ink hover:border-slate-300"
                  }`}>
                  <input type="radio" name="benar" className="sr-only" checked={benar === v} onChange={() => { setBenar(v); setSalin(""); }} />
                  {v ? "Ya, sudah sesuai" : "Belum, ada yang kurang"}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      )}

      {benar === false && (
        <p role="status" className="mt-6 max-w-2xl text-[14px] leading-relaxed text-slate-600">
          <strong className="font-semibold text-ink">Sanggah kemungkinan besar tidak mengubah hasil.</strong>{" "}
          Berkas tidak bisa diperbaiki atau diunggah ulang di masa sanggah. Jangan menulis alasan yang tidak sesuai
          berkas, dan jadikan catatan untuk seleksi berikutnya.
        </p>
      )}

      {benar && (
        <div className="mt-8 grid gap-x-12 gap-y-8 border-t border-slate-100 pt-8 lg:grid-cols-2">
          <div>
            <h3 className="text-[14.5px] font-semibold text-ink">Lengkapi datanya</h3>
            <div className="mt-4 space-y-4">
              {field("instansi", "Instansi", "Kementerian Hukum")}
              {field("jabatan", "Jabatan yang dilamar", "Analis Hukum Ahli Pertama")}
              {field("alasanPanitia", "Keterangan TMS dari panitia", "Salin persis dari akun SSCASN")}
              {field("dokumen", "Dokumen bukti yang sudah diunggah", alasan?.contohBukti ?? "")}
            </div>
          </div>
          <div className="max-lg:border-t max-lg:border-slate-100 max-lg:pt-8">
            <h3 className="text-[14.5px] font-semibold text-ink">Hasilnya</h3>
            <p className="mt-4 text-[14px] leading-[1.75] break-words whitespace-pre-wrap text-ink">{draf}</p>
            <button type="button"
              onClick={() => navigator.clipboard.writeText(draf).then(() => setSalin("ok"), () => setSalin("gagal"))}
              className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-maroon-600 px-6 text-sm font-medium text-white transition-colors hover:bg-maroon-700">
              {salin === "ok" ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}
              {salin === "ok" ? "Tersalin" : "Salin kalimat"}
            </button>
            <p role="status" className="mt-3 text-[12.5px] text-slate-500">
              {salin === "gagal" ? "Tidak bisa menyalin otomatis. Blok teksnya lalu salin manual." : "Baca ulang dan sesuaikan dengan berkasmu sebelum dikirim."}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
