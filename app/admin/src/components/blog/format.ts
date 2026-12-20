import type { PublishStatus, SortKey, SortOrder } from "@portfolio/schema";

const dateTime = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

/**
 * 日時 (ISO 8601) を日本時間の `YYYY/MM/DD HH:mm` にする
 * NOTE: サーバー (SSR) とブラウザで同じ表示になるよう、タイムゾーンを固定する
 */
export const formatDateTime = (iso: string): string => dateTime.format(new Date(iso));

/** 日時 (ISO 8601) を日本時間の日付 (`YYYY/MM/DD`) と時刻 (`HH:mm`) に分ける (表の列を狭くするため 2 行で表示する) */
export const splitDateTime = (iso: string): { date: string; time: string } => {
  const [date = "", time = ""] = formatDateTime(iso).split(" ");
  return { date, time };
};

export const STATUS_LABEL: Record<PublishStatus, string> = {
  published: "公開",
  draft: "下書き",
};

/** 並び順の選択肢 (値は `<sort>:<order>`) */
export const SORT_OPTIONS: readonly { value: `${SortKey}:${SortOrder}`; label: string }[] = [
  { value: "publishedAt:desc", label: "投稿日の新しい順" },
  { value: "publishedAt:asc", label: "投稿日の古い順" },
  { value: "updatedAt:desc", label: "編集日の新しい順" },
  { value: "updatedAt:asc", label: "編集日の古い順" },
  { value: "views:desc", label: "閲覧数の多い順" },
  { value: "views:asc", label: "閲覧数の少ない順" },
];
