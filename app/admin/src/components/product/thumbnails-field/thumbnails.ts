import { MAX_PRODUCT_THUMBNAILS } from "@portfolio/schema";
import type { ProductThumbnailResponse } from "../../../controller/product/schema";

/** エディタで編集中のサムネイル。file があれば新しく選んだもの (保存前)、なければ登録済みのもの */
export type EditorThumbnail = {
  /** 登録済みのものはサムネイルの ID、新しく選んだものは画面の中だけで使う ID */
  id: string;
  /** 表示する URL (新しく選んだものは object URL) */
  url: string;
  file?: File;
};

export const toEditorThumbnails = (
  thumbnails: readonly ProductThumbnailResponse[] = [],
): EditorThumbnail[] => thumbnails.map(({ id, url }) => ({ id, url }));

/** 選んだ画像を末尾に加える。上限を超える分は加えず、その枚数を rejected で返す */
export const addFiles = (
  thumbnails: readonly EditorThumbnail[],
  files: readonly File[],
): { thumbnails: EditorThumbnail[]; rejected: number } => {
  const accepted = files.slice(0, Math.max(0, MAX_PRODUCT_THUMBNAILS - thumbnails.length));
  return {
    thumbnails: [
      ...thumbnails,
      ...accepted.map((file) => ({
        id: crypto.randomUUID(),
        url: URL.createObjectURL(file),
        file,
      })),
    ],
    rejected: files.length - accepted.length,
  };
};

/** from 番目のサムネイルを to 番目に移す */
export const moveThumbnail = (
  thumbnails: readonly EditorThumbnail[],
  from: number,
  to: number,
): EditorThumbnail[] => {
  const next = [...thumbnails];
  const [item] = next.splice(from, 1);
  if (item) next.splice(to, 0, item);
  return next;
};

/** 登録済みの内容と同じか (新しく選んだ画像がなく、並び順も同じ) */
export const sameThumbnails = (
  thumbnails: readonly EditorThumbnail[],
  registered: readonly ProductThumbnailResponse[] = [],
): boolean =>
  thumbnails.length === registered.length &&
  thumbnails.every(({ id, file }, i) => file === undefined && id === registered[i]?.id);

/** 新しく選んだ画像のプレビュー (object URL) を解放する */
export const releasePreviews = (thumbnails: readonly EditorThumbnail[]): void => {
  for (const { url, file } of thumbnails) if (file) URL.revokeObjectURL(url);
};
