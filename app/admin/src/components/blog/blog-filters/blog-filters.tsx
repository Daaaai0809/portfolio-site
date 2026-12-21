import {
  PER_PAGE_OPTIONS,
  type PublishStatus,
  type SortKey,
  type SortOrder,
} from "@portfolio/schema";
import { Button, Input, Popover, Select } from "@portfolio/ui/components";
import { type FormEvent, useState } from "react";
import type { BlogTag } from "../../../domain/blog/blog";
import * as styles from "../../../styles/contents.css";
import { SORT_OPTIONS, STATUS_LABEL } from "../../shared/format";
import { type BlogListState, DEFAULT_LIST_STATE } from "../shared/list-query";
import { ChipPicker } from "../../shared/chip-picker/chip-picker";

export type BlogFiltersProps = {
  /** いまの検索条件 */
  state: BlogListState;
  /** 絞り込みに使えるタグ */
  tags: readonly BlogTag[];
  /** 検索条件を変える (1 ページ目に戻す) */
  onChange: (state: BlogListState) => void;
};

/**
 * 一覧の絞り込み・並び順
 * - タイトルは「検索」(Enter) で、ほかの条件は選んだときに反映する
 */
export const BlogFilters = ({ state, tags, onChange }: BlogFiltersProps) => {
  const [keyword, setKeyword] = useState(state.keyword ?? "");
  const apply = (next: Partial<BlogListState>) => onChange({ ...state, ...next, page: 1 });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    apply({ keyword: keyword.trim() || undefined });
  };

  const selectedTags = tags.filter((tag) => state.tagIds.includes(tag.id));
  const filtered =
    state.keyword !== undefined || state.tagIds.length > 0 || state.status !== undefined;

  return (
    <form className={styles.filters} role="search" aria-label="ブログの絞り込み" onSubmit={submit}>
      <div className={styles.filterKeyword}>
        <label className={styles.filterLabel} htmlFor="blog-filter-keyword">
          タイトル
        </label>
        <div className={styles.keywordRow}>
          <Input
            id="blog-filter-keyword"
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
        <span className={styles.filterLabel} id="blog-filter-tags-label">
          タグ
        </span>
        <Popover
          id="blog-filter-tags"
          label={
            selectedTags.length > 0
              ? selectedTags.map((tag) => tag.name).join("・")
              : "すべてのタグ"
          }
          title="タグで絞り込む (すべてを含むブログ)"
          variant="secondary"
        >
          <div className={styles.popoverBody}>
            <ChipPicker
              items={tags}
              emptyMessage="タグはまだありません。"
              selected={state.tagIds}
              label="絞り込むタグ"
              onChange={(tagIds) => apply({ tagIds })}
            />
            {state.tagIds.length > 0 ? (
              <Button size="sm" variant="ghost" onClick={() => apply({ tagIds: [] })}>
                タグの指定を外す
              </Button>
            ) : null}
          </div>
        </Popover>
      </div>
      <div className={styles.filterItem}>
        <label className={styles.filterLabel} htmlFor="blog-filter-status">
          状態
        </label>
        <Select
          id="blog-filter-status"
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
        <label className={styles.filterLabel} htmlFor="blog-filter-sort">
          並び順
        </label>
        <Select
          id="blog-filter-sort"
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
        <label className={styles.filterLabel} htmlFor="blog-filter-per-page">
          表示件数
        </label>
        <Select
          id="blog-filter-per-page"
          fullWidth={false}
          value={String(state.perPage)}
          options={PER_PAGE_OPTIONS.map((value) => ({
            value: String(value),
            label: `${value} 件`,
          }))}
          onChange={(event) =>
            apply({ perPage: Number(event.currentTarget.value) as BlogListState["perPage"] })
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
