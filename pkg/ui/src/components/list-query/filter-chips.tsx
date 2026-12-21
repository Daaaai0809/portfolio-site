import type { ReactNode } from "react";
import * as styles from "./list-query.css";

export type FilterChipOption = {
  value: string;
  label: ReactNode;
  /** ラベルの前に出すアイコンの URL (装飾として扱う) */
  icon?: string;
};

export type FilterChipsProps = {
  /** URL クエリの名前 (例: tech)。選んだ値ごとに `name=value` を送る */
  name: string;
  /** 絞り込みの名前 (例: 使用技術) */
  legend: string;
  options: readonly FilterChipOption[];
  /** 選んでいる値 */
  defaultSelected?: readonly string[];
  className?: string;
};

/**
 * 複数選択の絞り込み (チェックボックスをチップの見た目にしたもの)
 *
 * ListQueryForm の children に置く。選択を変えると (ListQueryForm の autoSubmit が有効なら) すぐに送信する
 */
export const FilterChips = ({
  name,
  legend,
  options,
  defaultSelected = [],
  className,
}: FilterChipsProps) => {
  if (options.length === 0) return null;
  const selected = new Set(defaultSelected);
  return (
    <fieldset className={[styles.fieldset, className].filter(Boolean).join(" ")}>
      <legend className={styles.legend}>{legend}</legend>
      <ul className={styles.chips}>
        {options.map((option) => (
          <li key={option.value}>
            <label className={styles.chip}>
              <input
                className={styles.chipInput}
                type="checkbox"
                name={name}
                value={option.value}
                defaultChecked={selected.has(option.value)}
              />
              {option.icon ? (
                <img className={styles.chipIcon} src={option.icon} alt="" loading="lazy" />
              ) : null}
              {option.label}
            </label>
          </li>
        ))}
      </ul>
    </fieldset>
  );
};
