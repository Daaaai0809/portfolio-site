import { IMAGE_CONTENT_TYPES, MAX_PRODUCT_THUMBNAILS } from "@portfolio/schema";
import { Button } from "@portfolio/ui/components";
import { type DragEvent, useRef, useState } from "react";
import * as styles from "../../../styles/contents.css";
import * as productStyles from "../../../styles/products.css";
import { type EditorThumbnail, moveThumbnail } from "./thumbnails";

const INPUT_ID = "product-thumbnails";
const HINT_ID = `${INPUT_ID}-description`;
const ERROR_ID = `${INPUT_ID}-error`;

export type ThumbnailsFieldProps = {
  /** 表示順に並べたサムネイル */
  thumbnails: readonly EditorThumbnail[];
  /** 画像を選んだとき */
  onAdd: (files: File[]) => void;
  /** 並べ替えたとき */
  onReorder: (thumbnails: EditorThumbnail[]) => void;
  /** 削除ボタンを押したとき (登録済みのものは、確認して削除するのを使う側で行う) */
  onRemove: (thumbnail: EditorThumbnail) => void;
  errors?: readonly string[];
  disabled?: boolean;
};

/**
 * Product のサムネイルの欄 (追加・並べ替え・削除)
 *
 * - 画像はまとめて選べる (MAX_PRODUCT_THUMBNAILS 枚まで)。保存するまで登録されないものには「未保存」と表示する
 * - 並べ替えはドラッグか ← → のボタンで行う。先頭の画像には「一覧に表示」と表示する
 */
export const ThumbnailsField = ({
  thumbnails,
  onAdd,
  onReorder,
  onRemove,
  errors = [],
  disabled = false,
}: ThumbnailsFieldProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  /** スクリーンリーダー向けの読み上げ (並べ替えの結果) */
  const [announcement, setAnnouncement] = useState("");
  const full = thumbnails.length >= MAX_PRODUCT_THUMBNAILS;

  const move = (index: number, offset: -1 | 1) => {
    const to = index + offset;
    if (to < 0 || to >= thumbnails.length) return;
    onReorder(moveThumbnail(thumbnails, index, to));
    setAnnouncement(`サムネイルを ${to + 1} 番目に移動しました`);
  };

  const onDragStart = (event: DragEvent, id: string) => {
    setDraggingId(id);
    event.dataTransfer.effectAllowed = "move";
    // NOTE: Firefox はデータを設定しないとドラッグが始まらない
    event.dataTransfer.setData("text/plain", id);
  };

  const onDragOver = (event: DragEvent, overId: string) => {
    if (draggingId === null) return;
    event.preventDefault();
    if (draggingId === overId) return;
    const from = thumbnails.findIndex(({ id }) => id === draggingId);
    const to = thumbnails.findIndex(({ id }) => id === overId);
    if (from >= 0 && to >= 0) onReorder(moveThumbnail(thumbnails, from, to));
  };

  return (
    <div className={styles.bodyField}>
      <div className={styles.bodyHeader}>
        <label className={styles.fieldLabel} htmlFor={INPUT_ID}>
          サムネイル ({thumbnails.length} / {MAX_PRODUCT_THUMBNAILS})
        </label>
        <Button
          size="sm"
          variant="secondary"
          disabled={disabled || full}
          onClick={() => inputRef.current?.click()}
        >
          画像を追加
        </Button>
      </div>
      {/* NOTE: 選んだ画像は下の一覧に出すため、入力欄は見せずにボタンから開く */}
      <input
        ref={inputRef}
        id={INPUT_ID}
        type="file"
        multiple
        accept={IMAGE_CONTENT_TYPES.join(",")}
        className={productStyles.visuallyHidden}
        tabIndex={-1}
        disabled={disabled || full}
        aria-describedby={errors.length > 0 ? `${HINT_ID} ${ERROR_ID}` : HINT_ID}
        onChange={(event) => {
          const input = event.currentTarget;
          onAdd([...(input.files ?? [])]);
          // NOTE: 取り消した画像をもう一度選んでも change が発火するよう、空に戻す
          input.value = "";
        }}
      />
      {thumbnails.length > 0 ? (
        <ol className={productStyles.thumbnailList} aria-label="サムネイル (表示順)">
          {thumbnails.map((thumbnail, index) => (
            <li
              key={thumbnail.id}
              className={productStyles.thumbnailItem}
              draggable={!disabled}
              data-dragging={draggingId === thumbnail.id ? "true" : undefined}
              onDragStart={(event) => onDragStart(event, thumbnail.id)}
              onDragOver={(event) => onDragOver(event, thumbnail.id)}
              onDrop={(event) => event.preventDefault()}
              onDragEnd={() => setDraggingId(null)}
            >
              <img
                className={productStyles.thumbnailImage}
                src={thumbnail.url}
                alt={`サムネイル ${index + 1}`}
                draggable={false}
              />
              <div className={productStyles.thumbnailLabels}>
                {index === 0 ? (
                  <span className={productStyles.thumbnailLabel}>一覧に表示</span>
                ) : null}
                {thumbnail.file ? (
                  <span className={productStyles.thumbnailUnsaved}>未保存</span>
                ) : null}
              </div>
              <div className={productStyles.thumbnailActions}>
                <div className={productStyles.thumbnailMoves}>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`サムネイル ${index + 1} を前へ移動`}
                    disabled={disabled || index === 0}
                    onClick={() => move(index, -1)}
                  >
                    ←
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`サムネイル ${index + 1} を後ろへ移動`}
                    disabled={disabled || index === thumbnails.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    →
                  </Button>
                </div>
                <Button
                  size="sm"
                  variant="danger"
                  aria-label={`サムネイル ${index + 1} を削除`}
                  disabled={disabled}
                  onClick={() => onRemove(thumbnail)}
                >
                  削除
                </Button>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className={productStyles.thumbnailsEmpty}>サムネイルはまだありません (任意)</p>
      )}
      <p className={productStyles.hint} id={HINT_ID}>
        PNG / JPEG / WebP / SVG (1 枚 5MB まで)。Product
        のページに並び順で表示し、先頭の画像を一覧にも使います。追加と並べ替えは保存すると反映され、登録済みの画像の削除はすぐに反映されます。
      </p>
      {errors.length > 0 ? (
        <p id={ERROR_ID} className={styles.fieldError} role="alert">
          {errors.join(" ")}
        </p>
      ) : null}
      <p className={productStyles.visuallyHidden} aria-live="polite">
        {announcement}
      </p>
    </div>
  );
};
