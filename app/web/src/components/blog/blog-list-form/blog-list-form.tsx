import { PER_PAGE_OPTIONS, type SortKey, type SortOrder } from "@portfolio/schema";
import { ListQueryForm } from "@portfolio/ui/components";
import { BLOG_LIST_PARAMS } from "../../../controller/blog/blogParams";
import { BLOG_LIST_PATH } from "../shared/blog-path";

export type BlogListFormProps = {
  keyword?: string;
  tagIds: readonly string[];
  sort: SortKey;
  order: SortOrder;
  perPage: number;
  className?: string;
};

const SORT_OPTIONS = [
  { value: "publishedAt", label: "投稿日" },
  { value: "updatedAt", label: "編集日" },
  { value: "views", label: "閲覧数" },
] satisfies { value: SortKey; label: string }[];

const ORDER_OPTIONS = [
  { value: "desc", label: "降順" },
  { value: "asc", label: "昇順" },
] satisfies { value: SortOrder; label: string }[];

/**
 * ブログの一覧の検索フォーム (タイトル・並び替え・順序・表示件数)
 *
 * island ("load") で使い、選択肢を選んだらすぐに送信する。選択中のタグは送信時に保つ
 */
export const BlogListForm = ({
  keyword,
  tagIds,
  sort,
  order,
  perPage,
  className,
}: BlogListFormProps) => (
  <ListQueryForm
    action={BLOG_LIST_PATH}
    label="ブログの検索"
    className={className}
    keyword={{
      name: BLOG_LIST_PARAMS.keyword,
      label: "タイトル",
      value: keyword,
      placeholder: "タイトルの一部",
    }}
    hidden={tagIds.map((id) => ({ name: BLOG_LIST_PARAMS.tag, value: id }))}
    selects={[
      { name: BLOG_LIST_PARAMS.sort, label: "並び替え", value: sort, options: SORT_OPTIONS },
      { name: BLOG_LIST_PARAMS.order, label: "順序", value: order, options: ORDER_OPTIONS },
      {
        name: BLOG_LIST_PARAMS.perPage,
        label: "表示件数",
        value: String(perPage),
        options: PER_PAGE_OPTIONS.map((n) => ({ value: String(n), label: `${n} 件` })),
      },
    ]}
  />
);

export default BlogListForm;
