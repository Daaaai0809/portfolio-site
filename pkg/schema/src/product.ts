import { z } from "zod";
import { idSchema } from "./id";
import { imageKeySchema } from "./image";
import { paginationInputSchema } from "./pagination";
import { sortInputSchema } from "./sort";
import { PUBLISH_STATUSES, publishStatusSchema } from "./status";

const TITLE_REQUIRED = "タイトルを入力してください";
const SUMMARY_REQUIRED = "概要を入力してください";

/** Product のサムネイル (R2 のオブジェクトキー)。種別 products の画像のみ受け付ける。未設定は null */
export const productThumbnailKeySchema = imageKeySchema
  .refine((key) => key.startsWith("products/"), "Product のサムネイルの画像ではありません")
  .nullish()
  .transform((key) => key ?? null);

/**
 * Product の作成・編集の入力 (admin → AdminService)。編集はすべての項目を置き換える
 * - タイトル・概要は必須 (タイトルは前後の空白を除く。概要の Markdown はそのまま保存する)
 * - サムネイルは任意。先に画像のアップロード (種別 products) で保存し、そのキーを渡す
 * - 公開状態は未指定なら下書き
 * - 使用技術は既存の ID (technologyIds) に加え、新しい技術名 (newTechnologyNames) も指定できる
 *   新しい技術名はその場で使用技術として登録して紐付ける (同じ名前の使用技術があればそれに紐付ける)
 * - 投稿日は初回の公開時、編集日は保存時にサービス層で設定する
 */
export const productInputSchema = z.object({
  title: z.string({ error: TITLE_REQUIRED }).trim().min(1, TITLE_REQUIRED),
  summary: z
    .string({ error: SUMMARY_REQUIRED })
    .refine((summary) => summary.trim() !== "", SUMMARY_REQUIRED),
  thumbnailKey: productThumbnailKeySchema,
  status: z.enum(PUBLISH_STATUSES, { error: "公開状態の指定が正しくありません" }).default("draft"),
  technologyIds: z
    .array(idSchema, { error: "使用技術の指定が正しくありません" })
    .nullish()
    .transform((ids) => [...new Set(ids ?? [])]),
  newTechnologyNames: z
    .array(z.string().trim(), { error: "新しい使用技術の指定が正しくありません" })
    .nullish()
    .transform((names) => [...new Set((names ?? []).filter((name) => name !== ""))]),
});
export type ProductInput = z.input<typeof productInputSchema>;
export type ParsedProductInput = z.output<typeof productInputSchema>;

/** 1 つまたは複数の値 (URL クエリの `?technologyIds=a&technologyIds=b` も受け付ける) を配列にする */
const toArray = (value: unknown): unknown[] =>
  value === undefined || value === null ? [] : Array.isArray(value) ? value : [value];

/**
 * Product の一覧の検索条件。URL クエリの文字列も受け付け、不正な値は既定値に丸める (エラーにしない)
 * - keyword: タイトルの部分一致。空は指定なし
 * - technologyIds: 指定した使用技術をすべて使う Product (AND)。ID の形式でない値は無視する
 * - status: 公開状態で絞り込む (admin のみ有効。公開サイトは常に公開済みのみ)
 * - page / perPage: ページネーション (既定 1 / 20)
 * - sort / order: 投稿日 / 編集日 / 閲覧数 × 昇順 / 降順 (既定: 投稿日の降順)
 */
export const productListQuerySchema = z
  .object({
    keyword: z
      .string()
      .trim()
      .optional()
      .catch(undefined)
      .transform((keyword) => keyword || undefined),
    technologyIds: z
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
export type ProductListQueryInput = Partial<z.input<typeof productListQuerySchema>>;
export type ProductListQuery = z.output<typeof productListQuerySchema>;
