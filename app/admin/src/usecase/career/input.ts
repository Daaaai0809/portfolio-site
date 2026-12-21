/** 管理画面のフォームの入力 */
export type CareerFormInput = {
  organization: string;
  department: string;
  summary: string;
  /** YYYY-MM-DD */
  startDate: string;
  /** YYYY-MM-DD。空 = 現在所属中 */
  endDate: string;
  /** 新しく選んだアイコンの画像。選んでいなければ null */
  icon: { contentType: string; data: ArrayBuffer } | null;
  /** 登録済みのアイコンを外す (編集のみ。新しい画像を選んだときは無視する) */
  removeIcon: boolean;
};
