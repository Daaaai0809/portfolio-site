const dateFormat = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** 日時を日本時間の日付 (YYYY/MM/DD) で表示する */
export const formatDate = (date: Date | string): string => dateFormat.format(new Date(date));

/** <time datetime> に入れる ISO 8601 の文字列 */
export const toIsoString = (date: Date | string): string => new Date(date).toISOString();
