import {
  type BlogListQuery,
  type BlogListQueryInput,
  blogListQuerySchema,
} from "@portfolio/schema";
import { toListSortParams } from "../../lib/list-sort";

/** 公開サイトのブログの一覧 (/blog) の URL クエリの名前 (タグは `?tag=a&tag=b` で複数指定する) */
export const BLOG_LIST_PARAMS = {
  keyword: "q",
  tag: "tag",
  page: "page",
  perPage: "perPage",
  sort: "sort",
  order: "order",
} as const;

/**
 * URL クエリを一覧の検索条件にする。並び順は `sort=views:desc` (並び順のセレクトボックス) と `sort=views&order=desc` のどちらも受け付ける
 * 並び順はセレクトボックスの選択肢にある組み合わせだけを受け付け、ほかは既定にする (値の検証・既定値への丸めは Usecase のスキーマで行う)
 * NOTE: 公開状態の絞り込みは公開サイトでは使わないため読まない
 */
export const toListQuery = (params: URLSearchParams): BlogListQueryInput => {
  const value = (name: string) => params.get(name) ?? undefined;
  const { sort, order } = toListSortParams(
    value(BLOG_LIST_PARAMS.sort),
    value(BLOG_LIST_PARAMS.order),
  );
  return {
    keyword: value(BLOG_LIST_PARAMS.keyword),
    tagIds: params.getAll(BLOG_LIST_PARAMS.tag),
    page: value(BLOG_LIST_PARAMS.page),
    perPage: value(BLOG_LIST_PARAMS.perPage),
    sort: sort as BlogListQueryInput["sort"],
    order: order as BlogListQueryInput["order"],
  };
};

/** URL クエリを既定値に丸めた検索条件にする (画面のフォームの初期値に使う。不正な値は既定値になる) */
export const parseListQuery = (params: URLSearchParams): BlogListQuery =>
  blogListQuerySchema.parse(toListQuery(params));
