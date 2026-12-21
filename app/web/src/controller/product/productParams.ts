import {
  DEFAULT_ORDER,
  DEFAULT_PAGE,
  DEFAULT_PER_PAGE,
  DEFAULT_SORT,
  type ProductListQuery,
  type ProductListQueryInput,
  productListQuerySchema,
} from "@portfolio/schema";
import { toListSortParams } from "../../lib/list-sort";

/** 公開サイトの Product の一覧 (/products) の URL クエリの名前 (使用技術は `?tech=a&tech=b` で複数指定する) */
export const PRODUCT_LIST_PARAMS = {
  keyword: "q",
  technology: "tech",
  page: "page",
  perPage: "perPage",
  sort: "sort",
  order: "order",
} as const;

/**
 * URL クエリを一覧の検索条件にする。並び順は `sort=views:desc` (並び順のセレクトボックス) と `sort=views&order=desc` のどちらも受け付ける。
 * 並び順はセレクトボックスの選択肢にある組み合わせだけを受け付け、ほかは既定にする
 * (値の検証・既定値への丸めは Usecase のスキーマで行う)
 */
export const toListQuery = (params: URLSearchParams): ProductListQueryInput => {
  const value = (name: string) => params.get(name) ?? undefined;
  const { sort, order } = toListSortParams(
    value(PRODUCT_LIST_PARAMS.sort),
    value(PRODUCT_LIST_PARAMS.order),
  );
  return {
    keyword: value(PRODUCT_LIST_PARAMS.keyword),
    technologyIds: params.getAll(PRODUCT_LIST_PARAMS.technology),
    page: value(PRODUCT_LIST_PARAMS.page),
    perPage: value(PRODUCT_LIST_PARAMS.perPage),
    sort: sort as ProductListQueryInput["sort"],
    order: order as ProductListQueryInput["order"],
  };
};

/** URL クエリを既定値に丸めた検索条件にする (画面の初期値・ページ送りの URL に使う。不正な値は既定値になる) */
export const parseListQuery = (params: URLSearchParams): ProductListQuery =>
  productListQuerySchema.parse(toListQuery(params));

/** 一覧の検索条件のうち、URL にする項目 (状態の絞り込みは公開サイトでは使わない) */
export type ProductListState = Pick<
  ProductListQuery,
  "keyword" | "technologyIds" | "page" | "perPage" | "sort" | "order"
>;

/** 検索条件の一覧の URL。既定値の項目は URL に含めない */
export const productListHref = (state: ProductListState): string => {
  const params = new URLSearchParams();
  if (state.keyword) params.set(PRODUCT_LIST_PARAMS.keyword, state.keyword);
  for (const id of state.technologyIds) params.append(PRODUCT_LIST_PARAMS.technology, id);
  if (state.sort !== DEFAULT_SORT) params.set(PRODUCT_LIST_PARAMS.sort, state.sort);
  if (state.order !== DEFAULT_ORDER) params.set(PRODUCT_LIST_PARAMS.order, state.order);
  if (state.perPage !== DEFAULT_PER_PAGE)
    params.set(PRODUCT_LIST_PARAMS.perPage, String(state.perPage));
  if (state.page !== DEFAULT_PAGE) params.set(PRODUCT_LIST_PARAMS.page, String(state.page));
  const query = params.toString();
  return query ? `/products?${query}` : "/products";
};
