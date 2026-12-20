import type { BlogTag } from "../../../domain/blog/blog";
import * as styles from "../../../styles/blogs.css";

export type TagPickerProps = {
  /** 選べるタグ (タグ名の順) */
  tags: readonly BlogTag[];
  /** 選んでいるタグの ID */
  selected: readonly string[];
  onChange: (selected: string[]) => void;
  /** 読み上げ用の名前 (fieldset の名前) */
  label: string;
  /** エラーなどの補足の id (aria-describedby) */
  describedBy?: string;
  disabled?: boolean;
};

/** タグの複数選択 (チェックボックスをチップの見た目にしたもの) */
export const TagPicker = ({
  tags,
  selected,
  onChange,
  label,
  describedBy,
  disabled,
}: TagPickerProps) => {
  if (tags.length === 0) {
    return <p className={styles.tagPickerEmpty}>タグはまだありません。</p>;
  }
  const toggle = (id: string, checked: boolean) =>
    onChange(
      checked
        ? // NOTE: 選んだ順ではなく、タグの一覧の順にそろえる
          tags.map((tag) => tag.id).filter((tagId) => tagId === id || selected.includes(tagId))
        : selected.filter((tagId) => tagId !== id),
    );
  return (
    <fieldset className={styles.tagPicker} aria-label={label} aria-describedby={describedBy}>
      {tags.map((tag) => (
        <label key={tag.id} className={styles.tagOption}>
          <input
            type="checkbox"
            checked={selected.includes(tag.id)}
            disabled={disabled}
            onChange={(event) => toggle(tag.id, event.currentTarget.checked)}
          />
          {tag.name}
        </label>
      ))}
    </fieldset>
  );
};
