import type { Tag } from "../../domain/tag/tag";

/** タグの出力 (ページ・API から JSON で返せるプレーンなオブジェクト) */
export type TagOutput = {
  id: string;
  name: string;
  /** タグが付いているブログの件数 (下書きを含む) */
  blogCount: number;
  /** ISO 8601 */
  createdAt: string;
  /** ISO 8601 */
  updatedAt: string;
};

export const toOutput = (tag: Tag): TagOutput => ({
  id: tag.id,
  name: tag.name,
  blogCount: tag.blogCount,
  createdAt: tag.createdAt.toISOString(),
  updatedAt: tag.updatedAt.toISOString(),
});
