import { DEFAULT_ORDER, DEFAULT_SORT, type SortKey, type SortOrder } from "@portfolio/schema";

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

/**
 * URL クエリの sort / order を、並び順のセレクトボックスの選択肢にある並び順と順序にする
 *
 * splitSortParam で分けたあと、選択肢にない組み合わせ (例: sort=views&order=asc の閲覧数の少ない順) は既定 (投稿日の新しい順。
 * sort / order とも undefined) にする。
 * NOTE: 選択肢にない並び順のままにすると、セレクトボックスは先頭の選択肢を表示し、結果の並びと食い違う。
 *       さらに絞り込み・件数を変えて送信すると、表示中の先頭の選択肢で送られて並び順が変わってしまう
 */
export const toListSortParams = (
  sortParam: string | undefined,
  orderParam: string | undefined,
): { sort: string | undefined; order: string | undefined } => {
  const { sort, order } = splitSortParam(sortParam, orderParam);
  const value = `${sort ?? DEFAULT_SORT}:${order ?? DEFAULT_ORDER}`;
  return LIST_SORT_OPTIONS.some((option) => option.value === value)
    ? { sort, order }
    : { sort: undefined, order: undefined };
};
