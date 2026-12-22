import pelamarData from "@/data/pelamar.json";
import { getDataset } from "@/lib/data";
import type { Jenjang, Formasi } from "@/lib/types";
import { searchFormasiList, normalizeQuery } from "@/lib/chat/search";
import { prettyJabatan } from "@/lib/normalize";
import { num, gajiRange, usiaRange } from "@/lib/format";
import { syaratFormasi, JAWABAN_KOSONG, cekKesiapan, ringkasKesiapan } from "@/lib/kesiapan";
import { extractAngkaSyarat, cleanDocText, formatIpk, formatTinggiCompact } from "@/lib/syarat";
import { INSTANSI_EDARAN_LIST, TIMELINE_STAGES, TIMELINE_META } from "@/data/timeline-cpns-2026";

export type ChatLinkCard = {
  title: string;
  subtitle: string;
  href: string;
  badge?: string;
  logo?: string | null;
  singkatan?: string | null;
};

export const TOOLS = [
  {
    type: "function",
    function: {
      name: "cari_formasi",
      description: "Cari daftar formasi CPNS 2026 asli dari database Portal CPNS berdasarkan jurusan/prodi, nama jabatan, instansi, lokasi, atau jenjang pendidikan.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "Kata kunci jurusan, jabatan, instansi, atau lokasi (mis. 'Informatika Jawa Barat', 'Akuntansi BPS')." },
          jenjang: {
            type: "string",
            enum: ["SLTA", "D-I", "D-II", "D-III", "D-IV", "S-1", "S-2", "S-3", "PROFESI"],
            description: "Filter jenjang pendidikan opsional.",
          },
          limit: { type: "number", description: "Jumlah maksimal hasil (1-6, default 5)." },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "cek_syarat_formasi",
      description: "Cocokkan profil pelamar (jenjang, jurusan/prodi, usia, STR) dengan syarat asli suatu formasi CPNS 2026 menggunakan mesin Cek Siap Daftar.",
      parameters: {
        type: "object",
        properties: {
          formasiId: { type: "string", description: "ID formasi (kosongkan jika menggunakan formasi yang sedang dibuka user)." },
          query: { type: "string", description: "Kata kunci nama jabatan/instansi jika formasiId tidak diketahui." },
          jenjang: {
            type: "string",
            enum: ["SLTA", "D-I", "D-II", "D-III", "D-IV", "S-1", "S-2", "S-3", "PROFESI"],
          },
          prodi: { type: "string", description: "Nama jurusan/program studi pelamar." },
          usia: { type: "number", description: "Usia pelamar saat ini dalam tahun." },
          punyaStr: { type: "boolean", description: "Apakah pelamar memiliki STR aktif (jika relevan)." },
        },
        required: ["jenjang"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "bandingkan_formasi",
      description: "Bandingkan 2 formasi CPNS 2026 secara berdampingan (kuota, gaji, batas usia, STR, syarat pendidikan) untuk disajikan dalam tabel.",
      parameters: {
        type: "object",
        properties: {
          queryA: { type: "string", description: "Kata kunci formasi pertama (mis. 'Pranata Komputer BPS')." },
          queryB: { type: "string", description: "Kata kunci formasi kedua (mis. 'Pranata Komputer Kemenimipas')." },
          jenjang: {
            type: "string",
            enum: ["SLTA", "D-I", "D-II", "D-III", "D-IV", "S-1", "S-2", "S-3", "PROFESI"],
          },
        },
        required: ["queryA", "queryB"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "surat_edaran_instansi",
      description: "Ambil detail syarat khusus resmi (IPK minimal, tinggi badan, kesamaptaan, dokumen wajib, tahapan SKB, nomor surat edaran) dan statistik kuota dari 23 instansi CPNS 2026.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "Nama atau singkatan instansi (mis. 'Kemenhut', 'BPS', 'Kemenimipas', 'BPK', 'BGN')." },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "jadwal_cpns",
      description: "Ambil jadwal resmi 27 tahapan seleksi CPNS 2026 sesuai Surat Kepala BKN No. 7758/B-KS.04.01/SD/K/2026.",
      parameters: {
        type: "object",
        properties: {
          filter: { type: "string", description: "Opsional kata kunci tahap (mis. 'pendaftaran', 'administrasi', 'sanggah', 'SKD', 'SKB')." },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "rekomendasi_fitur_belajar",
      description: "Tampilkan kartu rekomendasi fitur Portal CPNS (Tryout SKD/SKB Gratis, Padanan Jurusan, Statistik Pelamar, Kursi Saya, Bantuan Sanggah, atau Paket Belajar) yang relevan dengan pertanyaan user.",
      parameters: {
        type: "object",
        properties: {
          topik: {
            type: "string",
            enum: ["tryout", "padanan", "statistik", "kursi_saya", "sanggah", "paket"],
            description: "Jenis fitur yang paling relevan untuk disarankan.",
          },
        },
        required: ["topik"],
      },
    },
  },
] as const;

function pushUniqueCard(list: ChatLinkCard[], card: ChatLinkCard) {
  if (!list.some((l) => l.href === card.href)) {
    list.push(card);
  }
}

export async function runTool(
  name: string,
  rawArgs: string,
  collectedLinks: ChatLinkCard[],
  activeFormasiId: string | null,
  dataset: typeof getDataset,
): Promise<string> {
  let args: Record<string, unknown> = {};
  try {
    args = JSON.parse(rawArgs || "{}") as Record<string, unknown>;
  } catch {
    args = {};
  }

  if (name === "cari_formasi") {
    const query = String(args.query ?? "").trim();
    const jenjang = typeof args.jenjang === "string" ? (args.jenjang as Jenjang) : null;
    const limit = Math.min(Math.max(1, Number(args.limit ?? 5) || 5), 6);
    const ds = await dataset();
    const matched = searchFormasiList(ds.list, query, jenjang);
    const top = matched.top.slice(0, limit);

    for (const f of top.slice(0, 4)) {
      pushUniqueCard(collectedLinks, {
        title: prettyJabatan(f.jabatan.nama),
        subtitle: `${f.instansi.singkatan || f.instansi.nama} · ${f.lokasi.nama}`,
        href: `/formasi/${f.id}`,
        badge: `${num(f.jumlah)} kuota`,
        logo: f.instansi.logo ?? null,
        singkatan: f.instansi.singkatan ?? f.instansi.nama.slice(0, 3).toUpperCase(),
      });
    }

    return JSON.stringify({
      totalFormasiCocok: matched.count,
      totalKuotaCocok: matched.totalKuota,
      hasil: top.map((f) => ({
        jabatan: prettyJabatan(f.jabatan.nama),
        instansi: f.instansi.singkatan || f.instansi.nama,
        lokasi: f.lokasi.nama,
        kuota: f.jumlah,
        gaji: gajiRange(f.gaji.min, f.gaji.max) ?? "Cek pengumuman",
        usia: usiaRange(f.usia.min, f.usia.max) ?? "Cek pengumuman",
        butuhStr: f.butuhStr,
      })),
    });
  }

  if (name === "cek_syarat_formasi") {
    const ds = await dataset();
    const requestedId = typeof args.formasiId === "string" ? args.formasiId.trim() : "";
    let formasi = (requestedId ? ds.byId.get(requestedId) : undefined) ?? (activeFormasiId ? ds.byId.get(activeFormasiId) : undefined);

    if (!formasi && typeof args.query === "string" && args.query.trim()) {
      formasi = searchFormasiList(ds.list, args.query.trim(), null).top[0];
    }

    if (!formasi) {
      return JSON.stringify({
        error: "Formasi belum ditemukan. Minta user menyebutkan nama jabatan + instansi, atau buka halaman formasi yang dimaksud.",
      });
    }

    const syarat = syaratFormasi(formasi);
    const hariIni = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
    const jawaban = {
      ...JAWABAN_KOSONG,
      jenjang: (typeof args.jenjang === "string" ? args.jenjang : "") as Jenjang | "",
      prodi: typeof args.prodi === "string" ? args.prodi : "",
      usia: typeof args.usia === "number" && Number.isFinite(args.usia) ? args.usia : null,
      str: typeof args.punyaStr === "boolean" ? args.punyaStr : null,
    };

    const hasil = cekKesiapan(syarat, jawaban, hariIni);
    const ringkas = ringkasKesiapan(hasil);
    const angka = extractAngkaSyarat(formasi.persyaratan);
    const dokumenWajib = formasi.persyaratan
      .filter((p) => p.wajib && (!p.khusus || p.khusus === formasi.jenisFormasi))
      .slice(0, 5)
      .map((p) => cleanDocText(p.nama));

    pushUniqueCard(collectedLinks, {
      title: prettyJabatan(formasi.jabatan.nama),
      subtitle: `${formasi.instansi.singkatan || formasi.instansi.nama} · ${formasi.lokasi.nama}`,
      href: `/formasi/${formasi.id}`,
      badge: `${num(formasi.jumlah)} kuota`,
      logo: formasi.instansi.logo ?? null,
      singkatan: formasi.instansi.singkatan ?? formasi.instansi.nama.slice(0, 3).toUpperCase(),
    });

    return JSON.stringify({
      formasi: {
        jabatan: prettyJabatan(formasi.jabatan.nama),
        instansi: formasi.instansi.nama,
        lokasi: formasi.lokasi.nama,
        kuota: formasi.jumlah,
        ipkMin: angka.ipkMin !== null ? formatIpk(angka.ipkMin) : null,
        tinggiBadan: formatTinggiCompact(angka),
      },
      ringkasan: ringkas,
      rincianCek: hasil,
      contohDokumenWajib: dokumenWajib,
    });
  }

  if (name === "bandingkan_formasi") {
    const ds = await dataset();
    const jenjang = typeof args.jenjang === "string" ? (args.jenjang as Jenjang) : null;
    const fA = searchFormasiList(ds.list, String(args.queryA ?? ""), jenjang).top[0];
    const fB = searchFormasiList(ds.list, String(args.queryB ?? ""), jenjang).top.find((f) => !fA || f.id !== fA.id);

    if (!fA || !fB) {
      return JSON.stringify({
        error: "Salah satu formasi tidak ketemu di database. Minta user sebutkan nama jabatan atau instansi yang lebih spesifik.",
      });
    }

    for (const f of [fA, fB]) {
      pushUniqueCard(collectedLinks, {
        title: prettyJabatan(f.jabatan.nama),
        subtitle: `${f.instansi.singkatan || f.instansi.nama} · ${f.lokasi.nama}`,
        href: `/formasi/${f.id}`,
        badge: `${num(f.jumlah)} kuota`,
        logo: f.instansi.logo ?? null,
        singkatan: f.instansi.singkatan ?? f.instansi.nama.slice(0, 3).toUpperCase(),
      });
    }
    pushUniqueCard(collectedLinks, {
      title: "Bandingkan Detail di Halaman Bandingkan",
      subtitle: `${fA.instansi.singkatan || fA.instansi.nama} vs ${fB.instansi.singkatan || fB.instansi.nama}`,
      href: `/bandingkan?ids=${encodeURIComponent(`${fA.id},${fB.id}`)}`,
      badge: "Side-by-side",
      singkatan: "VS",
    });

    const summarize = (f: Formasi) => {
      const angka = extractAngkaSyarat(f.persyaratan);
      return {
        jabatan: prettyJabatan(f.jabatan.nama),
        instansi: f.instansi.singkatan || f.instansi.nama,
        lokasi: f.lokasi.nama,
        kuota: f.jumlah,
        gaji: gajiRange(f.gaji.min, f.gaji.max) ?? "Cek pengumuman",
        usia: usiaRange(f.usia.min, f.usia.max) ?? "Cek pengumuman",
        butuhStr: f.butuhStr,
        jenisFormasi: f.jenisFormasi,
        ipkMin: angka.ipkMin !== null ? formatIpk(angka.ipkMin) : "Cek edaran",
        tinggiBadan: formatTinggiCompact(angka) ?? "Tidak dicantumkan",
        semuaJurusan: f.terbukaSemuaJurusan,
        jumlahProdi: f.prodi.length,
      };
    };

    return JSON.stringify({ formasiA: summarize(fA), formasiB: summarize(fB) });
  }

  if (name === "surat_edaran_instansi") {
    const q = normalizeQuery(String(args.query ?? ""));
    const ds = await dataset();
    const instAgg = ds.instansi.find(
      (i) =>
        i.nama.toLowerCase().includes(q) ||
        (i.singkatan ?? "").toLowerCase().includes(q) ||
        i.slug.toLowerCase().includes(q),
    );
    const edaran = INSTANSI_EDARAN_LIST.find(
      (e) =>
        e.slug === instAgg?.slug ||
        e.namaResmi.toLowerCase().includes(q) ||
        e.singkatan.toLowerCase().includes(q) ||
        e.slug.toLowerCase().includes(q),
    );

    if (!instAgg && !edaran) {
      return JSON.stringify({
        error: "Instansi tidak ditemukan di daftar 23 instansi pusat CPNS 2026.",
        daftarSingkatan: INSTANSI_EDARAN_LIST.map((e) => e.singkatan),
      });
    }

    const slug = edaran?.slug ?? instAgg?.slug ?? "";
    if (instAgg) {
      pushUniqueCard(collectedLinks, {
        title: instAgg.nama,
        subtitle: `${num(instAgg.totalFormasi)} posisi formasi tersedia`,
        href: `/instansi/${instAgg.slug}`,
        badge: `${num(instAgg.totalKuota)} kuota`,
        logo: instAgg.logo ?? null,
        singkatan: instAgg.singkatan ?? instAgg.nama.slice(0, 3).toUpperCase(),
      });
    }
    if (edaran) {
      pushUniqueCard(collectedLinks, {
        title: `Surat Edaran ${edaran.singkatan} 2026`,
        subtitle: edaran.nomorPengumuman ?? "Pengumuman Resmi CPNS 2026",
        href: `/informasi?instansi=${edaran.slug}`,
        badge: edaran.hasPdf ? "PDF Resmi" : "Ringkasan",
        logo: instAgg?.logo ?? null,
        singkatan: edaran.singkatan,
      });
    }

    const pelamarRow = pelamarData.instansi.find(
      (p) =>
        p.nama.toLowerCase() === (instAgg?.nama ?? "").toLowerCase() ||
        p.nama.toLowerCase().includes(q),
    );

    return JSON.stringify({
      instansi: edaran?.namaResmi ?? instAgg?.nama,
      singkatan: edaran?.singkatan ?? instAgg?.singkatan,
      totalFormasi: instAgg?.totalFormasi ?? null,
      totalKuota: instAgg?.totalKuota ?? edaran?.totalKuota ?? null,
      statistikPelamarBkn: pelamarRow
        ? {
            perTanggal: pelamarData.updatedLabel,
            pelamar: pelamarRow.pelamar,
            submit: pelamarRow.submit,
          }
        : null,
      nomorPengumuman: edaran?.nomorPengumuman ?? null,
      situsResmi: edaran?.situsResmi ?? null,
      kuotaCatatan: edaran?.kuotaCatatan ?? null,
      rangkumanEksekutif: edaran?.rangkumanEksekutif ?? [],
      persyaratanKhusus: edaran?.persyaratanKhusus ?? [],
      tahapanDanBobot: edaran?.tahapanDanBobot ?? [],
      dokumenWajib: edaran?.dokumenWajib ?? [],
      slug,
    });
  }

  if (name === "jadwal_cpns") {
    const filter = normalizeQuery(String(args.filter ?? ""));
    const tokens = filter.split(/\s+/).filter((t) => t.length >= 2);
    const matched =
      tokens.length > 0
        ? TIMELINE_STAGES.filter(
            (s) =>
              s.isHighlight ||
              tokens.some(
                (t) => s.kegiatan.toLowerCase().includes(t) || s.phase.toLowerCase().includes(t),
              ),
          )
        : TIMELINE_STAGES;
    const stages = matched.length >= 6 ? matched : TIMELINE_STAGES;

    pushUniqueCard(collectedLinks, {
      title: "Jadwal 27 Tahapan & Surat Edaran",
      subtitle: `Surat Kepala BKN No. ${TIMELINE_META.nomorSurat}`,
      href: "/informasi",
      badge: "Resmi BKN",
      logo: "/brand/bkn-logo.svg",
      singkatan: "BKN",
    });

    return JSON.stringify({
      sumber: `Surat Kepala BKN No. ${TIMELINE_META.nomorSurat} (${TIMELINE_META.tanggalSurat})`,
      totalTahapan: TIMELINE_STAGES.length,
      tahapan: stages.map((s) => ({
        no: s.no,
        fase: s.phase,
        kegiatan: s.kegiatan,
        jadwal: s.jadwalText,
      })),
    });
  }

  if (name === "rekomendasi_fitur_belajar") {
    const topik = String(args.topik ?? "tryout");
    const MAP: Record<string, ChatLinkCard> = {
      tryout: {
        title: "Tryout CAT SKD & SKB 2026",
        subtitle: "Simulasi soal HOTS & diagnostik gratis pakai timer resmi",
        href: "/tryout",
        badge: "Gratis",
        singkatan: "CAT",
      },
      padanan: {
        title: "Cek Padanan Jurusan CPNS 2026",
        subtitle: "Cocokkan nama prodi ijazah dengan kualifikasi resmi SSCASN",
        href: "/padanan",
        badge: "Alat Bantu",
        singkatan: "PRD",
      },
      statistik: {
        title: "Statistik Pelamar & Rasio Persaingan BKN",
        subtitle: "Pantau instansi paling sepi hingga paling ketat dari data BKN",
        href: "/statistik",
        badge: "Data BKN",
        singkatan: "STK",
      },
      kursi_saya: {
        title: "Kursi Saya — Simulasi Peringkat & Rencana 7 Hari",
        subtitle: "Pantau posisimu di antara pesaing formasi target",
        href: "/dashboard?tab=profil&section=target",
        badge: "Dashboard",
        singkatan: "KS",
      },
      sanggah: {
        title: "Bantuan Draf Sanggah Administrasi",
        subtitle: "Susun teks sanggah sopan berbasis bukti dokumen",
        href: "/sanggah",
        badge: "Alat Bantu",
        singkatan: "SG",
      },
      paket: {
        title: "Paket Belajar SKD Intensif & All-Access",
        subtitle: "Akses 20+ paket tryout HOTS, analitik & pembahasan lengkap",
        href: "/paket",
        badge: "Mulai Rp9,9rb",
        singkatan: "PRO",
      },
    };
    const card = MAP[topik] ?? MAP.tryout;
    pushUniqueCard(collectedLinks, card);
    return JSON.stringify({ kartuDitampilkan: card.title, link: card.href });
  }

  return JSON.stringify({ error: "Tool tidak dikenal" });
}
