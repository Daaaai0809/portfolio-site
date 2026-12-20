import { Button, Input } from "@portfolio/ui/components";
import { type KeyboardEvent, useState } from "react";
import type { BlogTag } from "../../../domain/blog/blog";
import type { ITagApiClient } from "../../../repositories/tag/tagApiClient";
import * as styles from "../../../styles/contents.css";

export type NewTagFieldProps = {
  /** タグの保存先 */
  api: Pick<ITagApiClient, "create">;
  /** 作成したとき (エディタは一覧に加えて選んだ状態にする) */
  onCreated: (tag: BlogTag) => void;
  /** 作成の途中かが変わったとき (エディタは作成の途中は保存させない) */
  onPendingChange?: (pending: boolean) => void;
  disabled?: boolean;
};

const ID = "blog-new-tag";

/**
 * エディタからタグを作る欄
 * NOTE: エディタの <form> の中に置くため、<form> を入れ子にせず、Enter はブログの保存ではなくタグの追加にする
 */
export const NewTagField = ({ api, onCreated, onPendingChange, disabled }: NewTagFieldProps) => {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const add = async () => {
    setPending(true);
    onPendingChange?.(true);
    setError(null);
    try {
      const result = await api.create({ name });
      if (!result.ok) {
        setError(result.error.fieldErrors?.name?.join(" ") ?? result.error.message);
        return;
      }
      setName("");
      onCreated({ id: result.data.id, name: result.data.name });
    } finally {
      setPending(false);
      onPendingChange?.(false);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (name.trim()) void add();
  };

  return (
    <div className={styles.newTag}>
      <div className={styles.keywordRow}>
        <Input
          id={ID}
          value={name}
          placeholder="新しいタグ名"
          aria-label="新しいタグ名"
          aria-invalid={error ? "true" : undefined}
          aria-describedby={error ? `${ID}-error` : undefined}
          onChange={(event) => setName(event.currentTarget.value)}
          onKeyDown={onKeyDown}
          disabled={disabled || pending}
        />
        <Button
          variant="secondary"
          onClick={() => void add()}
          loading={pending}
          disabled={disabled || !name.trim()}
        >
          タグを追加
        </Button>
      </div>
      {error ? (
        <p id={`${ID}-error`} className={styles.fieldError} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
};
