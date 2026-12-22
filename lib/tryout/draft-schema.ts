import { z } from "zod";

const choice = z.enum(["A", "B", "C", "D", "E"]);
const id = z.string().min(1).max(80);
export const jalurSchema = z.enum(["UMUM", "CUMLAUDE", "DISABILITAS", "PAPUA", "DIASPORA"]);
export const answersSchema = z.record(id, z.object({
  selected: choice.nullable(),
  timeSpentSec: z.number().min(0).max(14400).default(0),
}));
export const draftSchema = z.object({
  sessionId: id,
  revision: z.number().int().nonnegative().max(2147483646),
  draft: z.object({
    answers: answersSchema,
    flagged: z.array(id).max(500),
    crossed: z.record(id, z.array(choice).max(5)),
    currentIdx: z.number().int().nonnegative(),
    jalur: jalurSchema,
    instansiSlug: z.string().max(140),
  }),
});
