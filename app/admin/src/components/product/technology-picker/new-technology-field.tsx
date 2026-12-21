import { Button, Input } from "@portfolio/ui/components";
import { type KeyboardEvent, useState } from "react";
import * as contents from "../../../styles/contents.css";
import * as styles from "../../../styles/products.css";

export type NewTechnologyFieldProps = {
  /** 保存時に登録する使用技術の名前 (まだ保存していないもの) */
  names: readonly string[];
  /**
   * 名前を加える。既存の使用技術と同じ名前なら、エディタはその使用技術を選んだ状態にして false を返す
   * (新しく登録しない)
   */
  onAdd: (name: string) => boolean;
  onRemove: (name: string) => void;
  disabled?: boolean;
};

const ID = "product-new-technology";

/**
 * エディタから使用技術を加える欄。加えた名前は Product の保存時に登録する (破線のチップで表示する)
 * NOTE: エディタの <form> の中に置くため、<form> を入れ子にせず、Enter は Product の保存ではなく使用技術の追加にする
 */
export const NewTechnologyField = ({
  names,
  onAdd,
  onRemove,
  disabled,
}: NewTechnologyFieldProps) => {
  const [name, setName] = useState("");

  const add = () => {
    const value = name.trim();
    if (!value) return;
    onAdd(value);
    setName("");
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    add();
  };

  return (
    <div className={contents.newTag}>
      {names.length > 0 ? (
        <ul className={styles.newTechnologies} aria-label="保存時に登録する使用技術">
          {names.map((value) => (
            <li key={value} className={styles.newTechnology}>
              {value}
              <span className={contents.muted}>(新規)</span>
              <button
                type="button"
                className={styles.newTechnologyRemove}
                aria-label={`${value} を外す`}
                onClick={() => onRemove(value)}
                disabled={disabled}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className={contents.keywordRow}>
        <Input
          id={ID}
          value={name}
          placeholder="新しい使用技術の名前"
          aria-label="新しい使用技術の名前"
          aria-describedby={`${ID}-description`}
          onChange={(event) => setName(event.currentTarget.value)}
          onKeyDown={onKeyDown}
          disabled={disabled}
        />
        <Button variant="secondary" onClick={add} disabled={disabled || !name.trim()}>
          追加
        </Button>
      </div>
      <p id={`${ID}-description`} className={styles.hint}>
        一覧にない使用技術は、名前を入れて追加すると Product の保存時に登録します
        (アイコンは使用技術の管理画面から設定できます)。
      </p>
    </div>
  );
};
