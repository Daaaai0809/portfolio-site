import {
  DEFAULT_ORDER,
  DEFAULT_PAGE,
  DEFAULT_PER_PAGE,
  DEFAULT_SORT,
  type ProductListQuery,
} from "@portfolio/schema";
import { PRODUCT_LIST_PARAMS } from "../../../controller/product/productParams";

/** 一覧の検索条件 (既定値に丸めたもの) */
export type ProductListState = ProductListQuery;

/** 一覧のパス */
export const PRODUCTS_PATH = "/products";

/** 検索条件を一覧の URL にする。既定値の条件は URL に含めない */
export const toListHref = (state: ProductListState): string => {
  const params = new URLSearchParams();
  if (state.keyword) params.set(PRODUCT_LIST_PARAMS.keyword, state.keyword);
  for (const id of state.technologyIds) params.append(PRODUCT_LIST_PARAMS.technology, id);
  if (state.status) params.set(PRODUCT_LIST_PARAMS.status, state.status);
  if (state.sort !== DEFAULT_SORT) params.set(PRODUCT_LIST_PARAMS.sort, state.sort);
  if (state.order !== DEFAULT_ORDER) params.set(PRODUCT_LIST_PARAMS.order, state.order);
  if (state.perPage !== DEFAULT_PER_PAGE)
    params.set(PRODUCT_LIST_PARAMS.perPage, String(state.perPage));
  if (state.page !== DEFAULT_PAGE) params.set(PRODUCT_LIST_PARAMS.page, String(state.page));
  const query = params.toString();
  return query ? `${PRODUCTS_PATH}?${query}` : PRODUCTS_PATH;
};

/** 既定の検索条件 (すべての Product・投稿日の新しい順・1 ページ目) */
export const DEFAULT_LIST_STATE: ProductListState = {
  keyword: undefined,
  technologyIds: [],
  status: undefined,
  page: DEFAULT_PAGE,
  perPage: DEFAULT_PER_PAGE,
  sort: DEFAULT_SORT,
  order: DEFAULT_ORDER,
};

/** 編集ページのパス */
export const editHref = (id: string): string => `${PRODUCTS_PATH}/${encodeURIComponent(id)}`;

/** 新規作成のページのパス */
export const NEW_PRODUCT_PATH = `${PRODUCTS_PATH}/new`;
