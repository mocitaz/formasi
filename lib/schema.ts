import { z } from "zod";

const nullableStr = z.string().nullable().optional().transform((v) => v ?? null);
const nullableNum = z
  .union([z.number(), z.string()])
  .nullable()
  .optional()
  .transform((v) => {
    if (v === null || v === undefined || v === "") return null;
    const n = typeof v === "number" ? v : Number(v);
    return Number.isFinite(n) ? n : null;
  });
const flag = z
  .union([z.string(), z.number(), z.boolean()])
  .nullable()
  .optional()
  .transform((v) => {
    if (v === null || v === undefined || v === "") return null;
    return v === true || v === 1 || v === "1" || v === "true";
  });

export const PersyaratanRawSchema = z.object({
  id: z.string().optional(),
  nama: z.string(),
  mandatory: z.union([z.number(), z.string(), z.boolean()]).nullable().optional(),
  jenis_formasi_nama: nullableStr,
  jabatan_id: nullableStr,
  lokasi_formasi_id: nullableStr,
});

export const FormasiRawSchema = z.object({
  id: z.string().min(1),
  event_id: z.string(),
  nama_event: z.string(),
  rekrutmen_id: nullableStr,
  instansi: z.string().min(1),
  jenis_pengadaan: z.string(),
  jenis_formasi: z.string(),
  periode: nullableNum,
  jabatan_kode: z.string(),
  nama_jabatan: z.string(),
  group_pendidikan: nullableStr,
  nama_pendidikan: nullableStr,
  lokasi_formasi: z.string(),
  is_disabilitas: flag,
  jumlah: z.number().int().nonnegative(),
  usia_min: nullableNum,
  usia_max: nullableNum,
  jobdesc: nullableStr,
  penghasilan_min: nullableNum,
  penghasilan_max: nullableNum,
  is_butuh_str: flag,
  persyaratan: z.array(PersyaratanRawSchema).nullable().optional().transform((v) => v ?? []),
});

export const EventItemSchema = z.object({
  event_id: z.string().min(1),
  nama_event: z.string().min(1),
});

export const EventResponseSchema = z.object({
  status: z.union([z.number(), z.string()]).optional(),
  error: z.literal(false),
  message: z.string().optional(),
  data: z.array(EventItemSchema),
});

export const SourceResponseSchema = z.object({
  status: z.union([z.number(), z.string()]).optional(),
  error: z.literal(false),
  message: z.string().optional(),
  data: z.array(FormasiRawSchema),
});

export type EventItem = z.infer<typeof EventItemSchema>;
export type FormasiRaw = z.infer<typeof FormasiRawSchema>;
