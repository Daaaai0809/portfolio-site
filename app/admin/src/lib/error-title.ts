/** エラーページの見出し・タイトル */
export const errorTitle = (status: number): string => {
  if (status === 401) return "401 Unauthorized";
  if (status === 403) return "403 Forbidden";
  return "Internal Server Error";
};
