import type { TagInput } from "@portfolio/schema";
import type { BlogCountScope } from "../../domain/tag/tagRepository";

/** タグの作成・編集の入力 */
export type TagContentInput = TagInput;

/** 一覧でブログの件数をどう数えるか */
export type TagListInput = BlogCountScope;
