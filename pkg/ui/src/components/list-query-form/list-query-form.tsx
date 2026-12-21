import { type ChangeEvent, useId } from "react";
import { Button } from "../button";
import { Input, Select, type SelectOption } from "../form";
import * as styles from "./list-query-form.css";

export type ListQueryKeyword = {
  /** URL クエリの名前 (例: q) */
  name: string;
  label: string;
  /** いまの値 */
  value?: string;
  placeholder?: string;
};

export type ListQuerySelect = {
  /** URL クエリの名前 (例: sort) */
  name: string;
  label: string;
  /** いまの値 */
  value: string;
  options: readonly SelectOption[];
};

export type ListQueryHidden = {
  name: string;
  value: string;
};

export type ListQueryFormProps = {
  /** 送信先 (一覧のパス) */
  action: string;
  /** フォームのラベル (role="search" の aria-label) */
  label: string;
  /** キーワードの入力欄。省略すると出さない */
  keyword?: ListQueryKeyword;
  /** 選択肢 (件数・並び順など)。選ぶとすぐに送信する */
  selects?: readonly ListQuerySelect[];
  /** 送信時に保つ条件 (例: 選択中のタグ)。同じ name を複数並べてよい */
  hidden?: readonly ListQueryHidden[];
  /** 送信ボタンの文字 (既定: 検索) */
  submitLabel?: string;
  className?: string;
};

/**
 * 一覧の検索条件のフォーム (GET)
 *
 * - キーワードは送信ボタン (Enter) で、選択肢は選んだときに送信する (requestSubmit。JS が動く island で使う)
 * - JS がなくても、送信ボタンですべての条件を送れる
 * - page は送らないため、送信すると 1 ページ目に戻る
 * - props はすべてプレーンな値のため、island の props にできる
 */
export const ListQueryForm = ({
  action,
  label,
  keyword,
  selects = [],
  hidden = [],
  submitLabel = "検索",
  className,
}: ListQueryFormProps) => {
  const id = useId();
  const submit = (event: ChangeEvent<HTMLSelectElement>) =>
    event.currentTarget.form?.requestSubmit();

  return (
    <form
      action={action}
      method="get"
      role="search"
      aria-label={label}
      className={className ? `${styles.form} ${className}` : styles.form}
    >
      {hidden.map((field, index) => (
        // NOTE: 同じ name が並ぶため、並び順の index も key に含める
        <input
          key={`${field.name}-${field.value}-${index}`}
          type="hidden"
          name={field.name}
          value={field.value}
        />
      ))}
      {keyword ? (
        <div className={styles.keyword}>
          <label className={styles.label} htmlFor={`${id}-keyword`}>
            {keyword.label}
          </label>
          <div className={styles.keywordRow}>
            <Input
              id={`${id}-keyword`}
              className={styles.input}
              type="search"
              name={keyword.name}
              defaultValue={keyword.value ?? ""}
              placeholder={keyword.placeholder}
            />
            <Button type="submit" variant="secondary">
              {submitLabel}
            </Button>
          </div>
        </div>
      ) : null}
      {selects.map((select) => (
        <div key={select.name} className={styles.item}>
          <label className={styles.label} htmlFor={`${id}-${select.name}`}>
            {select.label}
          </label>
          <Select
            id={`${id}-${select.name}`}
            name={select.name}
            fullWidth={false}
            defaultValue={select.value}
            options={select.options}
            onChange={submit}
          />
        </div>
      ))}
      {keyword ? null : (
        // NOTE: キーワードがないときも、JS なしで送れるように送信ボタンを出す
        <Button type="submit" variant="secondary">
          {submitLabel}
        </Button>
      )}
    </form>
  );
};
