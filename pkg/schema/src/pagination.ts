import { z } from "zod";

export const PER_PAGE_OPTIONS = [20, 50, 100] as const;
export type PerPage = (typeof PER_PAGE_OPTIONS)[number];

export const DEFAULT_PAGE = 1;
export const DEFAULT_PER_PAGE: PerPage = 20;

/**
 * ページネーションの入力。URL クエリの文字列も受け付け、範囲外・不正な値は既定値に丸める
 * - page: 1 始まりの整数 (既定 1)
 * - perPage: 20 | 50 | 100 (既定 20)
 */
export const paginationInputSchema = z.object({
  page: z.coerce.number().int().min(1).catch(DEFAULT_PAGE),
  perPage: z.coerce.number().pipe(z.literal(PER_PAGE_OPTIONS)).catch(DEFAULT_PER_PAGE),
});
export type PaginationInput = z.input<typeof paginationInputSchema>;
export type Pagination = z.output<typeof paginationInputSchema>;

/** ページネーションの出力スキーマ */
export const paginatedSchema = <T extends z.ZodType>(item: T) =>
  z.object({
    items: z.array(item),
    page: z.number().int().min(1),
    perPage: z.literal(PER_PAGE_OPTIONS),
    total: z.number().int().min(0),
    totalPages: z.number().int().min(1),
  });

export type Paginated<T> = {
  items: T[];
  page: number;
  perPage: PerPage;
  total: number;
  totalPages: number;
};

/** DB クエリの OFFSET を求める */
export const toOffset = ({ page, perPage }: Pagination): number => (page - 1) * perPage;

/** 取得結果と総件数からページネーションの出力を組み立てる。totalPages は 0 件でも 1 とする */
export const toPaginated = <T>(
  items: T[],
  total: number,
  { page, perPage }: Pagination,
): Paginated<T> => ({
  items,
  page,
  perPage,
  total,
  totalPages: Math.max(1, Math.ceil(total / perPage)),
});
