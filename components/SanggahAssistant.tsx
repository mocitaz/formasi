"use client";

import { useState } from "react";
import { AlertTriangle, Check, Copy, Lock } from "lucide-react";
import { ALASAN_TMS, susunSanggah } from "@/lib/sanggah";

const INPUT =
  "mt-1.5 h-10 w-full rounded-xl border border-[#DCE2EC] bg-white px-3.5 text-[13.5px] text-ink placeholder:text-slate-400 focus:border-[#0F172A] focus:outline-none";

export function SanggahAssistant() {
  const [alasanId, setAlasanId] = useState("");
  const [benar, setBenar] = useState<boolean | null>(null);
  const [data, setData] = useState({ alasanPanitia: "", jabatan: "", instansi: "", dokumen: "" });
  const [salin, setSalin] = useState<"" | "ok" | "gagal">("");
  const alasan = ALASAN_TMS.find((a) => a.id === alasanId);
  const draf = susunSanggah({ alasanId, ...data });

  const field = (k: keyof typeof data, label: string, placeholder: string) => (
    <label className="block text-[12.5px] font-semibold text-ink">
      {label}
      <input
        className={INPUT}
        value={data[k]}
        maxLength={300}
        placeholder={placeholder}
        onChange={(e) => setData({ ...data, [k]: e.target.value })}
      />
    </label>
  );

  return (
    <section className="overflow-hidden rounded-[24px] border border-[#E5E9F0] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDF1F7] bg-[#F8FAFC] px-6 py-4">
        <div>
          <h2 className="text-[16px] font-bold tracking-[-0.02em] text-ink">Asisten Penyusun Draf Sanggah</h2>
          <p className="mt-0.5 text-[12.5px] text-slate-500">
            Pilih kategori TMS untuk memeriksa kelayakan dan menyusun kalimat sanggah formal.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-slate-500">
          <Lock aria-hidden className="size-3.5 text-emerald-600" />
          Diproses lokal · Tidak dikirim ke server
        </span>
      </div>

      <div className="space-y-6 p-6">
        {/* Langkah 01 */}
        <div>
          <label className="block text-[13px] font-semibold text-ink">
            <span className="mr-2 font-mono text-[11.5px] font-bold text-slate-400">01</span>
            Kategori alasan Tidak Memenuhi Syarat (TMS)
            <select
              className={INPUT}
              value={alasanId}
              onChange={(e) => {
                setAlasanId(e.target.value);
                setBenar(null);
                setSalin("");
              }}
            >
              <option value="">Pilih kategori yang paling mendekati keterangan panitia…</option>
              {ALASAN_TMS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Langkah 02 */}
        {alasan && (
          <div className="space-y-4 rounded-2xl border border-[#EDF1F7] bg-[#F8FAFC] p-5">
            <div>
              <p className="text-[13px] font-semibold text-ink">
                <span className="mr-2 font-mono text-[11.5px] font-bold text-slate-400">02</span>
                Cocokkan ulang pada berkas yang sudah kamu unggah
              </p>
              <ul className="mt-2.5 space-y-1.5 text-[13px] leading-relaxed text-slate-600">
                {alasan.cek.map((c) => (
                  <li key={c} className="flex items-start gap-2">
                    <Check aria-hidden className="mt-1 size-3.5 shrink-0 text-ink" />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </div>

            <fieldset className="border-t border-[#E5E9F0] pt-4">
              <legend className="text-[13px] font-semibold text-ink">{alasan.syarat}. Apakah sudah sesuai?</legend>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {[true, false].map((v) => (
                  <label
                    key={String(v)}
                    className={`inline-flex h-9 cursor-pointer items-center rounded-xl border px-4 text-[13px] font-semibold transition-colors has-focus-visible:ring-2 has-focus-visible:ring-[#0F172A]/25 ${
                      benar === v
                        ? "border-[#0F172A] bg-[#0F172A] text-white"
                        : "border-[#DCE2EC] bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="benar"
                      className="sr-only"
                      checked={benar === v}
                      onChange={() => setBenar(v)}
                    />
                    {v ? "Ya, berkas saya sudah sesuai" : "Tidak / ada kekurangan di berkas"}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
        )}

        {benar === false && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/80 px-4 py-3.5 text-[13px] leading-relaxed text-amber-950"
          >
            <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0 text-amber-600" />
            <p>
              Kemungkinan besar sanggah tidak akan mengubah status TMS, karena berkas tidak bisa diperbaiki atau
              diunggah ulang pada masa sanggah. Hindari menuliskan alasan yang tidak sesuai fakta berkas dan jadikan
              catatan untuk persiapan seleksi berikutnya.
            </p>
          </div>
        )}

        {/* Langkah 03 */}
        {benar && (
          <div className="space-y-5 border-t border-[#EDF1F7] pt-5">
            <p className="text-[13px] font-semibold text-ink">
              <span className="mr-2 font-mono text-[11.5px] font-bold text-slate-400">03</span>
              Lengkapi detail untuk menyusun draf kalimat sanggah
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              {field("instansi", "Instansi tujuan", "mis. Kementerian Hukum")}
              {field("jabatan", "Jabatan yang dilamar", "mis. Analis Hukum Ahli Pertama")}
              {field("alasanPanitia", "Keterangan TMS dari panitia", "Salin persis dari akun SSCASN")}
              {field("dokumen", "Dokumen bukti yang sudah diunggah", `mis. ${alasan?.contohBukti ?? ""}`)}
            </div>

            <div className="rounded-2xl border border-[#E5E9F0] bg-[#F8FAFC] p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[13px] font-bold text-ink">Draf Kalimat Sanggah</p>
                <button
                  type="button"
                  onClick={() =>
                    navigator.clipboard.writeText(draf).then(
                      () => setSalin("ok"),
                      () => setSalin("gagal"),
                    )
                  }
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#0F172A] px-3 text-[12px] font-semibold text-white transition-colors hover:bg-[#1E293B]"
                >
                  {salin === "ok" ? <Check aria-hidden className="size-3.5" /> : <Copy aria-hidden className="size-3.5" />}
                  {salin === "ok" ? "Tersalin" : "Salin Draf"}
                </button>
              </div>
              <p className="mt-3 whitespace-pre-wrap rounded-xl border border-[#E5E9F0] bg-white p-4 text-[13.5px] leading-[1.7] text-ink">
                {draf}
              </p>
              <p role="status" className="mt-2.5 text-[12px] text-slate-500">
                {salin === "gagal" ? "Tidak bisa menyalin otomatis — blok teks lalu salin manual. " : ""}
                Baca ulang dan sesuaikan dengan fakta berkasmu sebelum dikirim melalui akun SSCASN.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
