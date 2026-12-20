import { z } from "zod";
import { idSchema } from "./id";
import { paginationInputSchema } from "./pagination";
import { sortInputSchema } from "./sort";
import { PUBLISH_STATUSES, publishStatusSchema } from "./status";

const TITLE_REQUIRED = "タイトルを入力してください";
const BODY_REQUIRED = "本文を入力してください";

/** 重複を除いたタグ ID の一覧 (未指定は空) */
const tagIdsSchema = z
  .array(idSchema, { error: "タグの指定が正しくありません" })
  .nullish()
  .transform((ids) => [...new Set(ids ?? [])]);

/**
 * ブログの作成・編集の入力 (admin → AdminService)。編集はすべての項目を置き換える
 * - タイトル・本文は必須 (タイトルは前後の空白を除く。本文の Markdown はそのまま保存する)
 * - 公開状態は未指定なら下書き
 * - タグは既存のタグの ID を指定する (存在するかはサービス層で確かめる)
 * - 投稿日は初回の公開時、編集日は保存時にサービス層で設定する
 */
export const blogInputSchema = z.object({
  title: z.string({ error: TITLE_REQUIRED }).trim().min(1, TITLE_REQUIRED),
  body: z.string({ error: BODY_REQUIRED }).refine((body) => body.trim() !== "", BODY_REQUIRED),
  status: z.enum(PUBLISH_STATUSES, { error: "公開状態の指定が正しくありません" }).default("draft"),
  tagIds: tagIdsSchema,
});
export type BlogInput = z.input<typeof blogInputSchema>;
export type ParsedBlogInput = z.output<typeof blogInputSchema>;

/** 1 つまたは複数の値 (URL クエリの `?tag=a&tag=b` も受け付ける) を配列にする */
const toArray = (value: unknown): unknown[] =>
  value === undefined || value === null ? [] : Array.isArray(value) ? value : [value];

/**
 * ブログの一覧の検索条件。URL クエリの文字列も受け付け、不正な値は既定値に丸める (エラーにしない)
 * - keyword: タイトルの部分一致。空は指定なし
 * - tagIds: 指定したタグをすべて持つブログ (AND)。ID の形式でない値は無視する
 * - status: 公開状態で絞り込む (admin のみ有効。公開サイトは常に公開済みのみ)
 * - page / perPage: ページネーション (既定 1 / 20)
 * - sort / order: 投稿日 / 編集日 / 閲覧数 × 昇順 / 降順 (既定: 投稿日の降順)
 */
export const blogListQuerySchema = z
  .object({
    keyword: z
      .string()
      .trim()
      .optional()
      .catch(undefined)
      .transform((keyword) => keyword || undefined),
    tagIds: z
      .unknown()
      .optional()
      .transform((value) => [
        ...new Set(toArray(value).filter((id): id is string => idSchema.safeParse(id).success)),
      ]),
    status: publishStatusSchema.optional().catch(undefined),
  })
  .extend(paginationInputSchema.shape)
  .extend(sortInputSchema.shape);
/** 一覧の検索条件の入力。すべて省略できる (省略・不正な値は既定値になる) */
export type BlogListQueryInput = Partial<z.input<typeof blogListQuerySchema>>;
export type BlogListQuery = z.output<typeof blogListQuerySchema>;
