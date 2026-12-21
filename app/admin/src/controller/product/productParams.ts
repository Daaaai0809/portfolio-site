import {
  type ProductListQuery,
  type ProductListQueryInput,
  productListQuerySchema,
} from "@portfolio/schema";

/** 一覧の URL クエリの名前 (使用技術は `?technology=a&technology=b` で複数指定する) */
export const PRODUCT_LIST_PARAMS = {
  keyword: "keyword",
  technology: "technology",
  status: "status",
  page: "page",
  perPage: "perPage",
  sort: "sort",
  order: "order",
} as const;

/** URL クエリを一覧の検索条件にする (値の検証・既定値への丸めは web のスキーマで行う) */
export const toListQuery = (params: URLSearchParams): ProductListQueryInput => {
  const value = (name: string) => params.get(name) ?? undefined;
  return {
    keyword: value(PRODUCT_LIST_PARAMS.keyword),
    technologyIds: params.getAll(PRODUCT_LIST_PARAMS.technology),
    status: value(PRODUCT_LIST_PARAMS.status) as ProductListQueryInput["status"],
    page: value(PRODUCT_LIST_PARAMS.page),
    perPage: value(PRODUCT_LIST_PARAMS.perPage),
    sort: value(PRODUCT_LIST_PARAMS.sort) as ProductListQueryInput["sort"],
    order: value(PRODUCT_LIST_PARAMS.order) as ProductListQueryInput["order"],
  };
};

/** URL クエリを既定値に丸めた検索条件にする (一覧の画面の初期値に使う。不正な値は既定値になる) */
export const parseListQuery = (params: URLSearchParams): ProductListQuery =>
  productListQuerySchema.parse(toListQuery(params));
