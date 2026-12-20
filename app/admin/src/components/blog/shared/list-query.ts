import {
  DEFAULT_ORDER,
  DEFAULT_PAGE,
  DEFAULT_PER_PAGE,
  DEFAULT_SORT,
  type BlogListQuery,
} from "@portfolio/schema";
import { BLOG_LIST_PARAMS } from "../../../controller/blog/blogParams";

/** 一覧の検索条件 (既定値に丸めたもの) */
export type BlogListState = BlogListQuery;

/** 一覧のパス */
export const BLOGS_PATH = "/blogs";

/** 検索条件を一覧の URL にする。既定値の条件は URL に含めない */
export const toListHref = (state: BlogListState): string => {
  const params = new URLSearchParams();
  if (state.keyword) params.set(BLOG_LIST_PARAMS.keyword, state.keyword);
  for (const id of state.tagIds) params.append(BLOG_LIST_PARAMS.tag, id);
  if (state.status) params.set(BLOG_LIST_PARAMS.status, state.status);
  if (state.sort !== DEFAULT_SORT) params.set(BLOG_LIST_PARAMS.sort, state.sort);
  if (state.order !== DEFAULT_ORDER) params.set(BLOG_LIST_PARAMS.order, state.order);
  if (state.perPage !== DEFAULT_PER_PAGE)
    params.set(BLOG_LIST_PARAMS.perPage, String(state.perPage));
  if (state.page !== DEFAULT_PAGE) params.set(BLOG_LIST_PARAMS.page, String(state.page));
  const query = params.toString();
  return query ? `${BLOGS_PATH}?${query}` : BLOGS_PATH;
};

/** 既定の検索条件 (すべてのブログ・投稿日の新しい順・1 ページ目) */
export const DEFAULT_LIST_STATE: BlogListState = {
  keyword: undefined,
  tagIds: [],
  status: undefined,
  page: DEFAULT_PAGE,
  perPage: DEFAULT_PER_PAGE,
  sort: DEFAULT_SORT,
  order: DEFAULT_ORDER,
};

/** 編集ページのパス */
export const editHref = (id: string): string => `${BLOGS_PATH}/${encodeURIComponent(id)}`;

/** 新規作成のページのパス */
export const NEW_BLOG_PATH = `${BLOGS_PATH}/new`;
