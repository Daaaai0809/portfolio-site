import {
  PER_PAGE_OPTIONS,
  type PublishStatus,
  type SortKey,
  type SortOrder,
} from "@portfolio/schema";
import { Button, Input, Popover, Select } from "@portfolio/ui/components";
import { type FormEvent, useState } from "react";
import type { ProductTechnologyResponse } from "../../../controller/product/schema";
import * as styles from "../../../styles/contents.css";
import { SORT_OPTIONS, STATUS_LABEL } from "../../shared/format";
import { type ProductListState, DEFAULT_LIST_STATE } from "../shared/list-query";
import { ChipPicker } from "../../shared/chip-picker/chip-picker";
import { toChipItems } from "../technology-picker/technology-chips";

export type ProductFiltersProps = {
  /** いまの検索条件 */
  state: ProductListState;
  /** 絞り込みに使える使用技術 (技術名の順) */
  technologies: readonly ProductTechnologyResponse[];
  /** 検索条件を変える (1 ページ目に戻す) */
  onChange: (state: ProductListState) => void;
};

/**
 * 一覧の絞り込み・並び順
 * - タイトルは「検索」(Enter) で、ほかの条件は選んだときに反映する
 */
export const ProductFilters = ({ state, technologies, onChange }: ProductFiltersProps) => {
  const [keyword, setKeyword] = useState(state.keyword ?? "");
  const apply = (next: Partial<ProductListState>) => onChange({ ...state, ...next, page: 1 });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    apply({ keyword: keyword.trim() || undefined });
  };

  const selectedTechnologies = technologies.filter((technology) =>
    state.technologyIds.includes(technology.id),
  );
  const filtered =
    state.keyword !== undefined || state.technologyIds.length > 0 || state.status !== undefined;

  return (
    <form
      className={styles.filters}
      role="search"
      aria-label="Product の絞り込み"
      onSubmit={submit}
    >
      <div className={styles.filterKeyword}>
        <label className={styles.filterLabel} htmlFor="product-filter-keyword">
          タイトル
        </label>
        <div className={styles.keywordRow}>
          <Input
            id="product-filter-keyword"
            type="search"
            value={keyword}
            placeholder="タイトルの一部"
            onChange={(event) => setKeyword(event.currentTarget.value)}
          />
          <Button type="submit" variant="secondary">
            検索
          </Button>
        </div>
      </div>
      <div className={styles.filterItem}>
        <span className={styles.filterLabel} id="product-filter-technologies-label">
          使用技術
        </span>
        <Popover
          id="product-filter-technologies"
          label={
            selectedTechnologies.length > 0
              ? selectedTechnologies.map((technology) => technology.name).join("・")
              : "すべての使用技術"
          }
          title="使用技術で絞り込む (すべてを使う Product)"
          variant="secondary"
        >
          <div className={styles.popoverBody}>
            <ChipPicker
              items={toChipItems(technologies)}
              emptyMessage="使用技術はまだありません。"
              selected={state.technologyIds}
              label="絞り込む使用技術"
              onChange={(technologyIds) => apply({ technologyIds })}
            />
            {state.technologyIds.length > 0 ? (
              <Button size="sm" variant="ghost" onClick={() => apply({ technologyIds: [] })}>
                使用技術の指定を外す
              </Button>
            ) : null}
          </div>
        </Popover>
      </div>
      <div className={styles.filterItem}>
        <label className={styles.filterLabel} htmlFor="product-filter-status">
          状態
        </label>
        <Select
          id="product-filter-status"
          fullWidth={false}
          value={state.status ?? ""}
          options={[
            { value: "", label: "すべて" },
            { value: "published", label: STATUS_LABEL.published },
            { value: "draft", label: STATUS_LABEL.draft },
          ]}
          onChange={(event) =>
            apply({ status: (event.currentTarget.value || undefined) as PublishStatus | undefined })
          }
        />
      </div>
      <div className={styles.filterItem}>
        <label className={styles.filterLabel} htmlFor="product-filter-sort">
          並び順
        </label>
        <Select
          id="product-filter-sort"
          fullWidth={false}
          value={`${state.sort}:${state.order}`}
          options={SORT_OPTIONS}
          onChange={(event) => {
            const [sort, order] = event.currentTarget.value.split(":") as [SortKey, SortOrder];
            apply({ sort, order });
          }}
        />
      </div>
      <div className={styles.filterItem}>
        <label className={styles.filterLabel} htmlFor="product-filter-per-page">
          表示件数
        </label>
        <Select
          id="product-filter-per-page"
          fullWidth={false}
          value={String(state.perPage)}
          options={PER_PAGE_OPTIONS.map((value) => ({
            value: String(value),
            label: `${value} 件`,
          }))}
          onChange={(event) =>
            apply({ perPage: Number(event.currentTarget.value) as ProductListState["perPage"] })
          }
        />
      </div>
      {filtered ? (
        <div className={styles.filterActions}>
          <Button
            variant="ghost"
            onClick={() => {
              setKeyword("");
              onChange({
                ...DEFAULT_LIST_STATE,
                sort: state.sort,
                order: state.order,
                perPage: state.perPage,
              });
            }}
          >
            絞り込みを解除
          </Button>
        </div>
      ) : null}
    </form>
  );
};
