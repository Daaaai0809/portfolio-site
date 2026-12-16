import type { Manifest } from "vite";

type MarkdownStylesProps = {
  /** `@portfolio/markdown/styles` を import する、app の client の input (例: `/app/markdown.ts`) */
  entry: string;
  /** テスト等で manifest を差し替える場合に渡す。省略時は `/dist/.vite/manifest.json` を読む */
  manifest?: Manifest;
};

const loadManifest = (): Manifest | undefined => {
  const files = import.meta.glob<{ default: Manifest }>("/dist/.vite/manifest.json", {
    eager: true,
  });
  return Object.values(files)[0]?.default;
};

/**
 * Markdown コンポーネント用の CSS (本文・コードハイライト・KaTeX) を読み込む
 *
 * - production: client のビルドの manifest から、entry が出力した CSS を <link> する
 * - development: entry を module として読み込み、Vite に CSS を挿入させる
 */
export const MarkdownStyles = ({ entry, manifest }: MarkdownStylesProps) => {
  if (!import.meta.env.PROD) return <script type="module" src={entry} />;

  const css = (manifest ?? loadManifest())?.[entry.replace(/^\//, "")]?.css ?? [];
  const base = import.meta.env.BASE_URL.replace(/\/?$/, "/");

  return (
    <>
      {css.map((file) => (
        <link rel="stylesheet" href={`${base}${file}`} />
      ))}
    </>
  );
};
