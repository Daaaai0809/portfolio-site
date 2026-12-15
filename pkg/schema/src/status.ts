import { z } from "zod";

export const PUBLISH_STATUSES = ["draft", "published"] as const;

/** 公開状態 */
export const publishStatusSchema = z.enum(PUBLISH_STATUSES);
export type PublishStatus = z.infer<typeof publishStatusSchema>;
