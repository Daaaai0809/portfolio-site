import { PER_PAGE_OPTIONS, type SortKey, type SortOrder } from "@portfolio/schema";
import { FilterChips, ListQueryForm } from "@portfolio/ui/components";
import { BLOG_LIST_PARAMS } from "../../../controller/blog/blogParams";
import { LIST_SORT_OPTIONS, toSortValue } from "../../../lib/list-sort";
import { BLOG_LIST_PATH } from "../shared/blog-path";

/** 絞り込みに出すタグ */
export type BlogTagFilterItem = {
  id: string;
  name: string;
  /** 公開済みの記事の件数 */
  blogCount: number;
};

/** 一覧の検索条件 (island の props にするため、シリアライズできる値だけにする) */
export type BlogListFormProps = {
  keyword: string | undefined;
  tagIds: readonly string[];
  sort: SortKey;
  order: SortOrder;
  perPage: number;
  /** 絞り込みに出すタグ */
  tags: readonly BlogTagFilterItem[];
  /** 条件を指定しているか (「条件をクリア」のリンクを出す) */
  filtered: boolean;
  className?: string;
};

const PER_PAGE_SELECT_OPTIONS = PER_PAGE_OPTIONS.map((n) => ({
  value: String(n),
  label: `${n} 件`,
}));

/**
 * ブログの一覧の検索条件 (タイトル・タグ・並び順・表示件数)
 *
 * GET で /blog に送り、条件を URL クエリにする。island で描画すると、タグ・並び順・表示件数を変えたらすぐに送信する。
 * タグは記事の件数を添えて出し、複数選ぶとすべてのタグを持つ記事に絞り込む (記事が 0 件のタグは、選択中でなければ出さない)
 */
export const BlogListForm = ({
  keyword,
  tagIds,
  sort,
  order,
  perPage,
  tags,
  filtered,
  className,
}: BlogListFormProps) => {
  const visibleTags = tags.filter((tag) => tag.blogCount > 0 || tagIds.includes(tag.id));
  return (
    <ListQueryForm
      action={BLOG_LIST_PATH}
      label="ブログの絞り込み"
      className={className}
      search={{
        name: BLOG_LIST_PARAMS.keyword,
        defaultValue: keyword ?? "",
        placeholder: "タイトルで検索",
        label: "タイトル",
      }}
      selects={[
        {
          // NOTE: 並び順と順序を 1 つの選択肢にまとめ、sort=<並び順>:<順序> で送る (blogParams の toListQuery で分ける)
          name: BLOG_LIST_PARAMS.sort,
          label: "並び順",
          options: LIST_SORT_OPTIONS,
          defaultValue: toSortValue(sort, order),
        },
        {
          name: BLOG_LIST_PARAMS.perPage,
          label: "表示件数",
          options: PER_PAGE_SELECT_OPTIONS,
          defaultValue: String(perPage),
        },
      ]}
      resetHref={filtered ? BLOG_LIST_PATH : undefined}
    >
      {visibleTags.length > 0 ? (
        <FilterChips
          name={BLOG_LIST_PARAMS.tag}
          legend="タグ"
          options={visibleTags.map((tag) => ({
            value: tag.id,
            label: `${tag.name} (${tag.blogCount})`,
          }))}
          defaultSelected={tagIds}
        />
      ) : null}
    </ListQueryForm>
  );
};

export default BlogListForm;
