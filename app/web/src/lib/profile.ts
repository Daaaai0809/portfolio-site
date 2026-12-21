/**
 * Home のプロフィールに表示する値
 *
 * NOTE: 管理画面からは編集せず、コードに固定で書く。画像は app/web/public の静的なファイル
 */
export const PROFILE = {
  name: "Daaaai0809",
  role: "Developer",
  /** GitHub のアイコン (https://github.com/Daaaai0809.png) を取得したもの */
  image: "/images/profile.jpg",
  links: {
    x: "https://x.com/big_doge_",
    github: "https://github.com/Daaaai0809",
    zenn: "https://zenn.dev/kabos0809",
  },
} as const;

export type SocialService = keyof typeof PROFILE.links;
