// NOTE: アプリ・Storybook で読み込むグローバルなスタイル (リセット・トークン・ページの既定) と、pkg/ui のコンポーネントのスタイル。
//       各アプリの CSS のエントリ (/app/style.ts) と .storybook/preview.ts から import する
import "./reset.css";
import "./theme.css";
import "./base.css";
import "./utilities.css";

// NOTE: HonoX は Server Component が import した CSS を配信しないため、コンポーネントのスタイルもここでまとめて含める (story 用は除く)
import.meta.glob(["../components/**/*.css.ts", "!../components/**/*.stories.css.ts"], {
  eager: true,
});
