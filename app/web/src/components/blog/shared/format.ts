const dateFormat = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** 日時 (ISO 8601) を日本時間の日付 (YYYY/MM/DD) にする */
export const formatDate = (iso: string): string => dateFormat.format(new Date(iso));

/** 閲覧数を 3 桁区切りにする */
export const formatViews = (views: number): string => views.toLocaleString("ja-JP");
