const todayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** 日時を日本時間の日付 (年・月・日) にする */
const toJstDate = (date: Date): { year: number; month: number; day: number } => {
  const [year = 0, month = 0, day = 0] = todayFormat.format(date).split("-").map(Number);
  return { year, month, day };
};

/**
 * 生年月日 (YYYY-MM-DD) と現在の日時から満年齢を求める
 * NOTE: 日付は日本時間で数える (誕生日の 0 時 (日本時間) に 1 歳増える)
 */
export const calcAge = (birthDate: string, now: Date): number => {
  const [birthYear = 0, birthMonth = 0, birthDay = 0] = birthDate.split("-").map(Number);
  const today = toJstDate(now);
  const hadBirthday =
    today.month > birthMonth || (today.month === birthMonth && today.day >= birthDay);
  return today.year - birthYear - (hadBirthday ? 0 : 1);
};

/** 生年月日 (YYYY-MM-DD) を「2002年8月9日」の形にする */
export const formatBirthDate = (birthDate: string): string => {
  const [year, month, day] = birthDate.split("-").map(Number);
  return `${year}年${month}月${day}日`;
};
