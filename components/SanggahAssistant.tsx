"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Panel } from "./Panel";
import { ALASAN_TMS, susunSanggah } from "@/lib/sanggah";

const INPUT = "mt-1 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-[13.5px] text-ink focus:border-ink/40 focus:outline-none focus:ring-2 focus:ring-[#DC2626]/25";

export function SanggahAssistant() {
  const [alasanId, setAlasanId] = useState("");
  const [benar, setBenar] = useState<boolean | null>(null);
  const [data, setData] = useState({ alasanPanitia: "", jabatan: "", instansi: "", dokumen: "" });
  const [salin, setSalin] = useState<"" | "ok" | "gagal">("");
  const alasan = ALASAN_TMS.find((a) => a.id === alasanId);
  const draf = susunSanggah({ alasanId, ...data });

  const field = (k: keyof typeof data, label: string, placeholder: string) => (
    <label className="block text-[12.5px] font-medium text-ink">
      {label}
      <input className={INPUT} value={data[k]} maxLength={300} placeholder={placeholder} onChange={(e) => setData({ ...data, [k]: e.target.value })} />
    </label>
  );

  return (
    <Panel title="Susun alasan sanggah" aside="Isian tidak dikirim ke server">
      <div className="space-y-5 p-4 sm:p-5">
        <label className="block text-[12.5px] font-medium text-ink">
          Alasan tidak memenuhi syarat (TMS)
          <select
            className={INPUT}
            value={alasanId}
            onChange={(e) => {
              setAlasanId(e.target.value);
              setBenar(null);
              setSalin("");
            }}
          >
            <option value="">Pilih yang paling mendekati</option>
            {ALASAN_TMS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </select>
        </label>

        {alasan && (
          <>
            <div>
              <p className="text-[13px] font-semibold text-ink">Cocokkan dulu di berkas yang sudah kamu unggah</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[13px] leading-relaxed text-ink/80">
                {alasan.cek.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
            <fieldset>
              <legend className="text-[13px] font-semibold text-ink">{alasan.syarat}. Benar?</legend>
              <div className="mt-2 flex gap-2">
                {[true, false].map((v) => (
                  <label
                    key={String(v)}
                    className={`flex h-9 cursor-pointer items-center rounded-xl px-4 text-[13px] font-medium has-focus-visible:ring-2 has-focus-visible:ring-[#DC2626]/40 ${benar === v ? "bg-ink text-white" : "bg-[#F5F5F7] text-ink/75 hover:bg-[#EDEDF0]"}`}
                  >
                    <input type="radio" name="benar" className="sr-only" checked={benar === v} onChange={() => setBenar(v)} />
                    {v ? "Ya, sudah kucek" : "Tidak"}
                  </label>
                ))}
              </div>
            </fieldset>
          </>
        )}

        {benar === false && (
          <p role="status" className="rounded-2xl bg-amber-50 px-4 py-3.5 text-[13px] leading-relaxed text-amber-950">
            Kemungkinan besar sanggah tidak mengubah hasil, karena berkas tidak bisa diperbaiki atau diunggah ulang di masa sanggah. Jangan menulis alasan yang
            tidak sesuai berkas. Simpan catatan ini untuk seleksi berikutnya.
          </p>
        )}

        {benar && (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              {field("instansi", "Instansi", "mis. Kementerian Hukum")}
              {field("jabatan", "Jabatan", "mis. Analis Hukum Ahli Pertama")}
              {field("alasanPanitia", "Keterangan panitia di SSCASN", "Salin persis")}
              {field("dokumen", "Dokumen yang membuktikan", `mis. ${alasan?.contohBukti ?? ""}`)}
            </div>
            <div>
              <div className="flex items-center justify-between">
                <p className="text-[13px] font-semibold text-ink">Draf</p>
                <button
                  type="button"
                  onClick={() =>
                    navigator.clipboard.writeText(draf).then(
                      () => setSalin("ok"),
                      () => setSalin("gagal"),
                    )
                  }
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-ink px-3 text-[12.5px] font-medium text-white hover:bg-ink/85"
                >
                  {salin === "ok" ? <Check aria-hidden className="size-3.5" /> : <Copy aria-hidden className="size-3.5" />}
                  {salin === "ok" ? "Tersalin" : "Salin"}
                </button>
              </div>
              <p className="mt-2 whitespace-pre-wrap rounded-2xl bg-[#F5F5F7] p-4 text-[13.5px] leading-relaxed text-ink">{draf}</p>
              <p role="status" className="mt-2 text-[12px] text-muted">
                {salin === "gagal" ? "Tidak bisa menyalin otomatis. Blok teksnya lalu salin manual. " : ""}
                Baca ulang dan sesuaikan dengan keadaanmu. Kirim sendiri lewat akun SSCASN.
              </p>
            </div>
          </>
        )}
      </div>
    </Panel>
  );
}
