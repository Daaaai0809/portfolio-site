import type { Meta, StoryObj } from "@storybook/react-vite";
import { type FormEvent, useState } from "react";
import { FilterChips } from "./filter-chips";
import { ListQueryForm } from "./list-query-form";
import * as s from "./list-query.stories.css";

type Args = {
  withSearch: boolean;
  withFilter: boolean;
  withReset: boolean;
  autoSubmit: boolean;
};

const icon = (label: string, color: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect width="16" height="16" rx="3" fill="${color}"/><text x="8" y="12" fill="#fff" font-family="sans-serif" font-size="10" text-anchor="middle">${label}</text></svg>`,
  )}`;

const technologies = [
  { value: "react", label: "React", icon: icon("R", "#149eca") },
  { value: "typescript", label: "TypeScript", icon: icon("T", "#3178c6") },
  { value: "cloudflare", label: "Cloudflare Workers", icon: icon("C", "#f38020") },
  { value: "go", label: "Go", icon: icon("G", "#00add8") },
  { value: "rust", label: "Rust" },
];

const selects = [
  {
    name: "perPage",
    label: "表示件数",
    options: [20, 50, 100].map((n) => ({ value: String(n), label: `${n} 件` })),
    defaultValue: "20",
  },
  {
    name: "sort",
    label: "並び順",
    options: [
      { value: "publishedAt", label: "投稿日" },
      { value: "updatedAt", label: "編集日" },
      { value: "views", label: "閲覧数" },
    ],
    defaultValue: "publishedAt",
  },
  {
    name: "order",
    label: "順序",
    options: [
      { value: "desc", label: "降順" },
      { value: "asc", label: "昇順" },
    ],
    defaultValue: "desc",
  },
];

/**
 * 一覧の検索条件のフォーム (@portfolio/ui/components の ListQueryForm / FilterChips)
 *
 * ブログ・Product などの一覧の上に置く。GET で送信して条件を URL クエリにする。
 * セレクトボックス・チップを変えるとすぐに送信する (autoSubmit)。キーワードは検索ボタン・Enter で送信する。
 * この story では送信を横取りし、送られる URL クエリを下に表示する
 */
const meta = {
  title: "Components/ListQueryForm",
  args: { withSearch: true, withFilter: true, withReset: true, autoSubmit: true },
  render: function Render({ withSearch, withFilter, withReset, autoSubmit }) {
    const [query, setQuery] = useState("");
    const onSubmit = (event: FormEvent<HTMLDivElement>) => {
      event.preventDefault();
      const form = event.target as HTMLFormElement;
      setQuery(new URLSearchParams(new FormData(form) as unknown as string[][]).toString());
    };
    return (
      <div className={s.stack} onSubmit={onSubmit}>
        <ListQueryForm
          search={
            withSearch ? { name: "q", placeholder: "タイトルで検索", defaultValue: "" } : undefined
          }
          selects={selects}
          hidden={{ keep: "引き継ぐ値" }}
          resetHref={withReset ? "#" : undefined}
          autoSubmit={autoSubmit}
        >
          {withFilter ? (
            <FilterChips
              name="tech"
              legend="使用技術"
              options={technologies}
              defaultSelected={["typescript"]}
            />
          ) : null}
        </ListQueryForm>
        <p className={s.output}>送信した URL クエリ: {query ? `?${query}` : "(未送信)"}</p>
      </div>
    );
  },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** キーワードなし (セレクトボックスの行に検索ボタンを出す) */
export const WithoutSearch: Story = { args: { withSearch: false, autoSubmit: false } };

/** 絞り込みなし */
export const WithoutFilter: Story = { args: { withFilter: false } };
