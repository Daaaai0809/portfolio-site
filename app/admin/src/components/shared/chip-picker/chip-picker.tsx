import type { ReactNode } from "react";
import * as styles from "../../../styles/contents.css";

/** 選べる項目 (タグ・使用技術など) */
export type ChipItem = {
  id: string;
  name: string;
  /** 名前の前に表示するもの (アイコンなど) */
  icon?: ReactNode;
};

export type ChipPickerProps = {
  /** 選べる項目 (表示する順) */
  items: readonly ChipItem[];
  /** 選んでいる項目の ID */
  selected: readonly string[];
  onChange: (selected: string[]) => void;
  /** 読み上げ用の名前 (fieldset の名前) */
  label: string;
  /** 選べる項目が無いときの表示 */
  emptyMessage: string;
  /** エラーなどの補足の id (aria-describedby) */
  describedBy?: string;
  disabled?: boolean;
};

/** 複数選択 (チェックボックスをチップの見た目にしたもの) */
export const ChipPicker = ({
  items,
  selected,
  onChange,
  label,
  emptyMessage,
  describedBy,
  disabled,
}: ChipPickerProps) => {
  if (items.length === 0) {
    return <p className={styles.tagPickerEmpty}>{emptyMessage}</p>;
  }
  const toggle = (id: string, checked: boolean) =>
    onChange(
      checked
        ? // NOTE: 選んだ順ではなく、項目の一覧の順にそろえる
          items
            .map((item) => item.id)
            .filter((itemId) => itemId === id || selected.includes(itemId))
        : selected.filter((itemId) => itemId !== id),
    );
  return (
    <fieldset className={styles.tagPicker} aria-label={label} aria-describedby={describedBy}>
      {items.map((item) => (
        <label key={item.id} className={styles.tagOption}>
          <input
            type="checkbox"
            checked={selected.includes(item.id)}
            disabled={disabled}
            onChange={(event) => toggle(item.id, event.currentTarget.checked)}
          />
          {item.icon}
          {item.name}
        </label>
      ))}
    </fieldset>
  );
};
