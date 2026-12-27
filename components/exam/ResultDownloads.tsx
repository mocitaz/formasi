import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import type { DocumentKind, PreparedDocument, ResultInput } from "@/lib/tryout/documents";

const LABEL: Record<DocumentKind, string> = { report: "Rapor", certificate: "Sertifikat", card: "Kartu skor" };

/** Pratinjau rapor, sertifikat, dan kartu skor sebelum diunduh. */
export function ResultDownloads({ input, kinds, onClose }: { input: ResultInput; kinds: DocumentKind[]; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [kind, setKind] = useState(kinds[0]);
  const [ready, setReady] = useState<Partial<Record<DocumentKind, PreparedDocument>>>({});
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // Data hasil tidak berubah selama dialog terbuka
  const source = useRef(input);
  const made = useRef(new Map<DocumentKind, Promise<PreparedDocument>>());

  useEffect(() => { dialog.current?.showModal(); }, []);

  useEffect(() => {
    let active = true;
    let job = made.current.get(kind);
    if (!job) {
      job = import("@/lib/tryout/documents").then((m) => m.prepareDocument(kind, source.current));
      made.current.set(kind, job);
    }
    setFailed(false);
    job.then((doc) => { if (active) setReady((r) => ({ ...r, [kind]: doc })); }, () => {
      made.current.delete(kind);
      if (active) setFailed(true);
    });
    return () => { active = false; };
  }, [kind, attempt]);

  function close() {
    const jobs = [...made.current.values()];
    // Unduhan yang baru diklik masih membaca alamatnya, jadi dilepas belakangan
    setTimeout(() => void import("@/lib/tryout/documents").then((m) => jobs.forEach((job) => job.then(m.releaseDocument, () => {}))), 60_000);
    onClose();
  }

  const doc = ready[kind];
  return (
    <dialog ref={dialog} onClose={close} aria-label="Unduh hasil"
      onClick={(e) => { if (e.target === e.currentTarget) dialog.current?.close(); }}
      className="m-auto h-[min(54rem,calc(100dvh-1.5rem))] max-h-none w-[min(56rem,calc(100vw-1.5rem))] max-w-none overflow-hidden rounded-2xl bg-white p-0 text-slate-900 backdrop:bg-slate-900/50">
      <div className="flex h-full flex-col">
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-200 pr-3 pl-5 sm:pl-6">
          <div role="group" aria-label="Pilih dokumen" className="flex gap-5 sm:gap-7">
            {kinds.map((k) => (
              <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}
                className={`-mb-px min-h-14 border-b-2 text-[14px] font-semibold ${kind === k ? "border-maroon-600 text-maroon-700" : "border-transparent text-slate-500 hover:text-ink"}`}>
                {LABEL[k]}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Tutup" className="grid size-10 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-ink">
            <X aria-hidden className="size-4.5" />
          </button>
        </header>

        <div key={kind} className="min-h-0 flex-1 overflow-y-auto bg-slate-100 p-4 sm:p-8">
          {failed ? (
            <div role="alert" className="grid h-full place-items-center text-center text-[14px] text-slate-600">
              <p>Dokumen gagal dibuat.<button type="button" onClick={() => setAttempt((n) => n + 1)} className="ml-1.5 min-h-10 font-semibold text-maroon-700 hover:underline">Coba lagi</button></p>
            </div>
          ) : !doc ? (
            <div role="status" className="grid h-full place-items-center text-[13.5px] text-slate-500">Menyiapkan pratinjau…</div>
          ) : (
            <div className="flex min-h-full flex-col items-center justify-center gap-6">
              {doc.previews.map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={src} src={src} alt={`Pratinjau ${LABEL[kind].toLowerCase()}${doc.previews.length > 1 ? ` lembar ${i + 1}` : ""}`}
                  style={{ aspectRatio: doc.ratio }} className={`w-full bg-white shadow-lg shadow-slate-900/10 ${doc.ratio > 1 ? "" : kind === "card" ? "max-w-[30rem]" : "max-w-[40rem]"}`} />
              ))}
            </div>
          )}
        </div>

        <footer className="flex shrink-0 items-center justify-between gap-4 border-t border-slate-200 px-5 py-3.5 sm:px-6">
          <p className="min-w-0 truncate text-[12.5px] text-slate-500 max-sm:hidden">{doc?.files[0].name}</p>
          <div className="flex shrink-0 gap-2 max-sm:w-full">
            {doc ? doc.files.map((file, i) => (
              <a key={file.format} href={file.url} download={file.name}
                className={`inline-flex h-11 items-center justify-center rounded-full px-6 text-[14px] font-semibold max-sm:flex-1 ${i === 0 ? "bg-maroon-600 text-white hover:bg-maroon-700" : "order-first border border-slate-300 hover:bg-slate-50"}`}>
                Unduh {file.format}
              </a>
            )) : <span className="inline-flex h-11 items-center justify-center rounded-full bg-maroon-600 px-6 text-[14px] font-semibold text-white opacity-50 max-sm:flex-1">Unduh</span>}
          </div>
        </footer>
      </div>
    </dialog>
  );
}
