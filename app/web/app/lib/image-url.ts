/** 画像が未設定のときに使うデフォルトアイコン (web の public/ に置いた静的アセット) */
export const DEFAULT_IMAGE_PATH = "/images/default-icon.svg";

/**
 * 画像の配信 URL を生成する。キーが未設定ならデフォルトアイコンにフォールバックする
 * @param baseUrl R2 のカスタムドメインのベース URL (ASSETS_BASE_URL)
 * @param key R2 のオブジェクトキー (DB に保存した値)
 */
export const imageUrl = (baseUrl: string, key: string | null | undefined): string => {
  if (!key) return DEFAULT_IMAGE_PATH;
  return `${baseUrl.replace(/\/+$/, "")}/${key.split("/").map(encodeURIComponent).join("/")}`;
};
