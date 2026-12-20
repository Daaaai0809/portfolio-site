import {
  type BlogListQuery,
  type BlogListQueryInput,
  blogListQuerySchema,
} from "@portfolio/schema";

/** 一覧の URL クエリの名前 (タグは `?tag=a&tag=b` で複数指定する) */
export const BLOG_LIST_PARAMS = {
  keyword: "keyword",
  tag: "tag",
  status: "status",
  page: "page",
  perPage: "perPage",
  sort: "sort",
  order: "order",
} as const;

/** URL クエリを一覧の検索条件にする (値の検証・既定値への丸めは web のスキーマで行う) */
export const toListQuery = (params: URLSearchParams): BlogListQueryInput => {
  const value = (name: string) => params.get(name) ?? undefined;
  return {
    keyword: value(BLOG_LIST_PARAMS.keyword),
    tagIds: params.getAll(BLOG_LIST_PARAMS.tag),
    status: value(BLOG_LIST_PARAMS.status) as BlogListQueryInput["status"],
    page: value(BLOG_LIST_PARAMS.page),
    perPage: value(BLOG_LIST_PARAMS.perPage),
    sort: value(BLOG_LIST_PARAMS.sort) as BlogListQueryInput["sort"],
    order: value(BLOG_LIST_PARAMS.order) as BlogListQueryInput["order"],
  };
};

/** URL クエリを既定値に丸めた検索条件にする (一覧の画面の初期値に使う。不正な値は既定値になる) */
export const parseListQuery = (params: URLSearchParams): BlogListQuery =>
  blogListQuerySchema.parse(toListQuery(params));
