import type { Tag } from "../../domain/tag/tag";

/** タグの出力 (RPC で返せるプレーンなオブジェクト) */
export type TagOutput = {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
};

/** タグと、そのタグが付いたブログの件数 */
export type TagWithBlogCountOutput = TagOutput & {
  blogCount: number;
};

export const toOutput = (tag: Tag): TagOutput => ({
  id: tag.id,
  name: tag.name,
  createdAt: tag.createdAt,
  updatedAt: tag.updatedAt,
});
