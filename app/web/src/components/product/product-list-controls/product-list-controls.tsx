import { PER_PAGE_OPTIONS, type SortKey, type SortOrder } from "@portfolio/schema";
import { FilterChips, ListQueryForm } from "@portfolio/ui/components";
import { PRODUCT_LIST_PARAMS } from "../../../controller/product/productParams";
import { LIST_SORT_OPTIONS, toSortValue } from "../../../lib/list-sort";
import type { TechnologyItem } from "../technology-list/technology-list";

/** 一覧の検索条件 (island の props にするため、シリアライズできる値だけにする) */
export type ProductListControlsProps = {
  keyword: string | undefined;
  technologyIds: readonly string[];
  perPage: number;
  sort: SortKey;
  order: SortOrder;
  /** 絞り込みに出す使用技術 */
  technologies: readonly TechnologyItem[];
  /** 条件を指定しているか (「条件をクリア」のリンクを出す) */
  filtered: boolean;
  className?: string;
};

const PER_PAGE_SELECT_OPTIONS = PER_PAGE_OPTIONS.map((n) => ({
  value: String(n),
  label: `${n} 件`,
}));

/**
 * Product の一覧の検索条件 (キーワード・使用技術・並び順・表示件数)
 *
 * GET で /products に送り、条件を URL クエリにする。island で描画すると、使用技術・表示件数・並び順を変えたらすぐに送信する
 */
export const ProductListControls = ({
  keyword,
  technologyIds,
  perPage,
  sort,
  order,
  technologies,
  filtered,
  className,
}: ProductListControlsProps) => (
  <ListQueryForm
    action="/products"
    label="Product の絞り込み"
    className={className}
    search={{
      name: PRODUCT_LIST_PARAMS.keyword,
      defaultValue: keyword ?? "",
      placeholder: "タイトルで検索",
      label: "タイトル",
    }}
    selects={[
      {
        // NOTE: 並び順と順序を 1 つの選択肢にまとめ、sort=<並び順>:<順序> で送る (productParams の toListQuery で分ける)
        name: PRODUCT_LIST_PARAMS.sort,
        label: "並び順",
        options: LIST_SORT_OPTIONS,
        defaultValue: toSortValue(sort, order),
      },
      {
        name: PRODUCT_LIST_PARAMS.perPage,
        label: "表示件数",
        options: PER_PAGE_SELECT_OPTIONS,
        defaultValue: String(perPage),
      },
    ]}
    resetHref={filtered ? "/products" : undefined}
  >
    <FilterChips
      name={PRODUCT_LIST_PARAMS.technology}
      legend="使用技術"
      options={technologies.map((technology) => ({
        value: technology.id,
        label: technology.name,
        icon: technology.iconUrl,
      }))}
      defaultSelected={technologyIds}
    />
  </ListQueryForm>
);

export default ProductListControls;
