/** 管理画面のフォームの入力 */
export type TechnologyFormInput = {
  name: string;
  /** 新しく選んだアイコンの画像。選んでいなければ null */
  icon: { contentType: string; data: ArrayBuffer } | null;
  /** 登録済みのアイコンを外す (編集のみ。新しい画像を選んだときは無視する) */
  removeIcon: boolean;
};
