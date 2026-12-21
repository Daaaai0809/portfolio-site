import { DEFAULT_ORDER, DEFAULT_PAGE, DEFAULT_PER_PAGE, DEFAULT_SORT } from "@portfolio/schema";
import type { BlogListQuery } from "@portfolio/schema";
import { BLOG_LIST_PARAMS } from "../../../controller/blog/blogParams";
import { BLOG_LIST_PATH } from "./blog-path";

export { BLOG_LIST_PATH, blogPath } from "./blog-path";

/** ブログの一覧の検索条件 (既定値に丸めたもの。公開状態は使わない) */
export type BlogListState = Omit<BlogListQuery, "status">;

/** 検索条件を一覧の URL にする。既定値の条件は URL に含めない */
export const blogListHref = (state: BlogListState): string => {
  const params = new URLSearchParams();
  if (state.keyword) params.set(BLOG_LIST_PARAMS.keyword, state.keyword);
  for (const id of state.tagIds) params.append(BLOG_LIST_PARAMS.tag, id);
  if (state.sort !== DEFAULT_SORT) params.set(BLOG_LIST_PARAMS.sort, state.sort);
  if (state.order !== DEFAULT_ORDER) params.set(BLOG_LIST_PARAMS.order, state.order);
  if (state.perPage !== DEFAULT_PER_PAGE)
    params.set(BLOG_LIST_PARAMS.perPage, String(state.perPage));
  if (state.page !== DEFAULT_PAGE) params.set(BLOG_LIST_PARAMS.page, String(state.page));
  const query = params.toString();
  return query ? `${BLOG_LIST_PATH}?${query}` : BLOG_LIST_PATH;
};

/** タグの選択を切り替えた一覧の URL (1 ページ目に戻す) */
export const toggleTagHref = (state: BlogListState, tagId: string): string =>
  blogListHref({
    ...state,
    tagIds: state.tagIds.includes(tagId)
      ? state.tagIds.filter((id) => id !== tagId)
      : [...state.tagIds, tagId],
    page: DEFAULT_PAGE,
  });

/** 1 つのタグだけで絞り込んだ一覧の URL (記事のタグのリンクに使う) */
export const tagHref = (tagId: string): string =>
  blogListHref({
    keyword: undefined,
    tagIds: [tagId],
    page: DEFAULT_PAGE,
    perPage: DEFAULT_PER_PAGE,
    sort: DEFAULT_SORT,
    order: DEFAULT_ORDER,
  });
