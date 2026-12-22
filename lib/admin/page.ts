export const PAGE_SIZE = 25;

export function pageInfo(total: number, requested: number) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(pages, Number.isSafeInteger(requested) && requested > 0 ? requested : 1);
  return { total, page, pages, offset: (page - 1) * PAGE_SIZE };
}

export function searchPattern(term: string) {
  return "%" + term.replace(/[\\%_]/g, "\\$&") + "%";
}
