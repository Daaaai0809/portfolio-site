import { IMAGE_CONTENT_TYPES } from "@portfolio/schema";
import { useEffect, useState } from "hono/jsx";
import { type FieldOwnProps, splitFieldProps } from "./text-field";
import { Field } from "./field";
import { Input } from "./input";
import * as styles from "./form.css";

export type ImageFieldProps = FieldOwnProps & {
  /** 受け付ける形式。省略時は pkg/schema の IMAGE_CONTENT_TYPES (アップロードできる画像の形式) */
  accept?: string;
  /** すでに登録されている画像の URL (編集画面など)。新しいファイルを選ぶまでプレビューに表示する */
  defaultSrc?: string;
  disabled?: boolean;
};

/**
 * 画像のファイル入力のフィールド (プレビュー付き)
 *
 * NOTE: 選んだファイルのプレビューはブラウザ上で動くため、アプリでは island (app/islands/) から使う。
 *       Server Component から直接使うと、defaultSrc のプレビューだけが表示される
 */
export const ImageField = (props: ImageFieldProps) => {
  const { accept, defaultSrc, disabled, ...fieldProps } = props;
  const { field, control } = splitFieldProps(fieldProps);
  const [selected, setSelected] = useState<{ url: string; name: string } | undefined>(undefined);

  // NOTE: 選び直したとき・アンマウント時に、前のプレビューの object URL を解放する
  useEffect(() => {
    if (!selected) return;
    return () => URL.revokeObjectURL(selected.url);
  }, [selected]);

  const onChange = (event: Event) => {
    const file = (event.target as HTMLInputElement).files?.[0];
    setSelected(
      file && file.type.startsWith("image/")
        ? { url: URL.createObjectURL(file), name: file.name }
        : undefined,
    );
  };

  const src = selected?.url ?? defaultSrc;

  return (
    <Field {...field}>
      <Input
        {...control}
        type="file"
        accept={accept ?? IMAGE_CONTENT_TYPES.join(",")}
        disabled={disabled}
        onChange={onChange}
      />
      {src ? (
        <figure class={styles.preview}>
          <img
            class={styles.previewImage}
            src={src}
            alt={selected ? `選択した画像のプレビュー: ${selected.name}` : "現在の画像"}
          />
          <figcaption class={styles.previewCaption}>
            {selected ? `選択した画像: ${selected.name}` : "現在の画像"}
          </figcaption>
        </figure>
      ) : null}
    </Field>
  );
};
