import { z } from "zod";

export const SORT_KEYS = ["publishedAt", "updatedAt", "views"] as const;
export const SORT_ORDERS = ["asc", "desc"] as const;

export const DEFAULT_SORT = "publishedAt" satisfies (typeof SORT_KEYS)[number];
export const DEFAULT_ORDER = "desc" satisfies (typeof SORT_ORDERS)[number];

/** ソートの入力。不正な値は既定値 (publishedAt / desc) に丸める */
export const sortInputSchema = z.object({
  sort: z.enum(SORT_KEYS).catch(DEFAULT_SORT),
  order: z.enum(SORT_ORDERS).catch(DEFAULT_ORDER),
});
export type SortInput = z.input<typeof sortInputSchema>;
export type Sort = z.output<typeof sortInputSchema>;
export type SortKey = Sort["sort"];
export type SortOrder = Sort["order"];
