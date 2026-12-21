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

/**
 * Home の About に表示する自己紹介
 * NOTE: 現在の所属は管理画面から編集するため DB (admin_profile_org) に持つ。それ以外はコードに固定で書く
 */
export const ABOUT = {
  /** 出身 */
  birthplace: "埼玉県",
  /** 生年月日 (YYYY-MM-DD)。年齢は表示時の日付 (日本時間) から求める */
  birthDate: "2002-08-09",
  /** 自己紹介の文章。要素ごとに段落にし、段落の中の改行 (\n) はそのまま改行して表示する */
  paragraphs: [
    "主にサーバーサイドエンジニアをしています。最近は専らHono等TypeScriptのフレームワークを使って開発することが多いですが、GoやPHPなどでの開発経験もあります。",
    "Web系の開発が多いですが、最近は現実世界に形が残るものを何か作れないかと日々ネタ探しに勤しんでいます。",
    "趣味では車いじりやドリフトを嗜んでいます。いつの間にか大体の整備は1人でできるようになってきてしまいました。最近の目標はTIG溶接が綺麗にできるようになることです。\nドリフトの方は月1回程度の頻度でサーキットに出向いてます。たまに大会にも出場していたりするので、もしご縁があればその際はどうぞよろしくお願いします。",
  ],
} as const;
