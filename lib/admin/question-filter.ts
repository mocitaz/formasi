import type { ContentStatus, Difficulty, QuestionCategory } from "@/lib/tryout/taxonomy";

// Dipisah dari questions.ts karena dipakai di browser, sedangkan questions.ts membaca berkas di server
export type QuestionFilter = {
  category: "ALL" | QuestionCategory;
  subTopic: string;
  difficulty: "" | Difficulty;
  status: "" | ContentStatus;
  practice: "" | "YES" | "NO";
  search: string;
  page: number;
};
export const EMPTY_FILTER: QuestionFilter = { category: "ALL", subTopic: "", difficulty: "", status: "", practice: "", search: "", page: 1 };
