import type { FormEvent, ReactNode } from "react";
import { Button } from "../button";
import { Input } from "../form/input";
import { Select, type SelectOption } from "../form/select";
import * as styles from "./list-query.css";

export type ListQuerySearch = {
  /** URL クエリの名前 (例: q) */
  name: string;
  defaultValue?: string;
  placeholder?: string;
  /** 入力欄の名前 (読み上げ用。既定: キーワード) */
  label?: string;
};

export type ListQuerySelect = {
  /** URL クエリの名前 (例: sort) */
  name: string;
  label: string;
  options: readonly SelectOption[];
  defaultValue?: string;
};

export type ListQueryFormProps = {
  /** 送信先。省略するといまの URL (パス) に送る */
  action?: string;
  /** キーワードの入力欄。省略すると出さない */
  search?: ListQuerySearch;
  /** 件数・並び順などのセレクトボックス (並べた順に表示する) */
  selects?: readonly ListQuerySelect[];
  /** フォームに出さずに引き継ぐ URL クエリ */
  hidden?: Readonly<Record<string, string | readonly string[] | undefined>>;
  /** 絞り込みの部品 (FilterChips など)。セレクトボックスの下に置く */
  children?: ReactNode;
  /** 検索ボタンの文字 (既定: 検索) */
  submitLabel?: string;
  /** 条件をすべて外した一覧の URL。渡すと「条件をクリア」のリンクを出す */
  resetHref?: string;
  /**
   * セレクトボックス・チェックボックスを変えたらすぐに送信する (既定: true)。
   * JavaScript が動いている (web では island として描画した) ときだけ有効で、それ以外は検索ボタンで送信する
   */
  autoSubmit?: boolean;
  /** フォームの名前 (読み上げ用。既定: 絞り込み) */
  label?: string;
  className?: string;
};

/** 値が変わったらすぐに送信する入力か (テキストの入力欄は検索ボタン・Enter で送信する) */
const submitsOnChange = (target: EventTarget): boolean =>
  target instanceof HTMLSelectElement ||
  (target instanceof HTMLInputElement && (target.type === "checkbox" || target.type === "radio"));

/**
 * 一覧の検索条件のフォーム (キーワード・件数・並び順・絞り込み)
 *
 * - GET で送信し、条件を URL クエリにする (SSR の一覧で使う。JavaScript がなくても検索ボタンで動く)
 * - 送信すると page は URL から外れるため、条件を変えると 1 ページ目に戻る
 * - 使用技術・タグなどの複数選択の絞り込みは children に FilterChips を置く
 */
export const ListQueryForm = ({
  action,
  search,
  selects = [],
  hidden = {},
  children,
  submitLabel = "検索",
  resetHref,
  autoSubmit = true,
  label = "絞り込み",
  className,
}: ListQueryFormProps) => {
  const onChange = autoSubmit
    ? (event: FormEvent<HTMLFormElement>) => {
        if (submitsOnChange(event.target)) event.currentTarget.requestSubmit();
      }
    : undefined;
  return (
    <form
      method="get"
      action={action}
      role="search"
      aria-label={label}
      className={[styles.form, className].filter(Boolean).join(" ")}
      onChange={onChange}
    >
      {Object.entries(hidden).flatMap(([name, value]) =>
        (typeof value === "string" ? [value] : (value ?? [])).map((item) => (
          <input key={`${name}=${item}`} type="hidden" name={name} value={item} />
        )),
      )}
      {search ? (
        <div className={styles.searchRow}>
          <label className={styles.searchInput}>
            <span className={styles.visuallyHidden}>{search.label ?? "キーワード"}</span>
            <Input
              type="search"
              name={search.name}
              defaultValue={search.defaultValue}
              placeholder={search.placeholder}
            />
          </label>
          <Button type="submit">{submitLabel}</Button>
        </div>
      ) : null}
      {selects.length > 0 || resetHref || !search ? (
        <div className={styles.selectRow}>
          {selects.map((select) => (
            <label key={select.name} className={styles.selectLabel}>
              {select.label}
              <Select
                name={select.name}
                options={select.options}
                defaultValue={select.defaultValue}
                size="sm"
                fullWidth={false}
              />
            </label>
          ))}
          {/* NOTE: キーワードの入力欄がないときは、JavaScript なしでも送れるようにここに検索ボタンを置く */}
          {search ? null : (
            <Button type="submit" size="sm" variant="secondary">
              {submitLabel}
            </Button>
          )}
          {resetHref ? (
            <a className={styles.reset} href={resetHref}>
              条件をクリア
            </a>
          ) : null}
        </div>
      ) : null}
      {children}
    </form>
  );
};
