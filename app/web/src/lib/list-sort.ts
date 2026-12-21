import type { SortKey, SortOrder } from "@portfolio/schema";

/** 公開サイトの一覧 (ブログ・Product) の並び順の選択肢。並び順と順序を 1 つの選択肢にまとめる */
export const LIST_SORT_OPTIONS = [
  { value: "publishedAt:desc", label: "投稿日が新しい順" },
  { value: "publishedAt:asc", label: "投稿日が古い順" },
  { value: "updatedAt:desc", label: "編集日が新しい順" },
  { value: "views:desc", label: "閲覧数が多い順" },
] as const satisfies readonly { value: `${SortKey}:${SortOrder}`; label: string }[];

/** 並び順の選択肢の値 (`<並び順>:<順序>`) */
export const toSortValue = (sort: SortKey, order: SortOrder): string => `${sort}:${order}`;

/**
 * URL クエリの sort / order を並び順と順序にする
 *
 * 並び順のセレクトボックスは 1 つの値 (`sort=views:desc`) で送るため、sort に順序が付いていればそれを使う。
 * 付いていなければ order を使う (`sort=views&order=desc`)。値の検証・既定値への丸めはスキーマで行う
 */
export const splitSortParam = (
  sort: string | undefined,
  order: string | undefined,
): { sort: string | undefined; order: string | undefined } => {
  if (sort === undefined || !sort.includes(":")) return { sort, order };
  const [key, sortOrder] = sort.split(":", 2);
  return { sort: key, order: sortOrder };
};
