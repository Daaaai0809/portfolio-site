import type { Manifest } from "vite";

type StylesheetProps = {
  /** スタイルを import する、app の client の input (例: `/app/style.ts`) */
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

/** entry とその静的 import のチャンク (共有している *.css.ts など) が出力した CSS を集める */
const collectCss = (manifest: Manifest, key: string, seen = new Set<string>()): string[] => {
  if (seen.has(key)) return [];
  seen.add(key);
  const chunk = manifest[key];
  if (!chunk) return [];
  return [
    ...(chunk.css ?? []),
    ...(chunk.imports ?? []).flatMap((imported) => collectCss(manifest, imported, seen)),
  ];
};

/**
 * app の CSS (vanilla-extract 等) を読み込む
 *
 * NOTE: サーバー専用。`@portfolio/ui/stylesheet` から import する。ブラウザ側 (island) のモジュールに含まれると、
 *       manifest の import.meta.glob が存在しない URL を読みに行き、island の読み込みが失敗するため、
 *       `@portfolio/ui/components` には含めない
 *
 * HonoX は Server Component が import した CSS を配信しないため、スタイルは client の input (entry) にまとめて import し、
 * その出力をここで読み込む
 * - production: client のビルドの manifest から、entry (と entry が import するチャンク) が出力した CSS を <link> する
 * - development: entry を module として読み込み、Vite に CSS を挿入させる
 */
export const Stylesheet = ({ entry, manifest }: StylesheetProps) => {
  if (!import.meta.env.PROD) return <script type="module" src={entry} />;

  const resolved = manifest ?? loadManifest();
  const css = resolved ? [...new Set(collectCss(resolved, entry.replace(/^\//, "")))] : [];
  const base = import.meta.env.BASE_URL.replace(/\/?$/, "/");

  return (
    <>
      {css.map((file) => (
        <link rel="stylesheet" href={`${base}${file}`} />
      ))}
    </>
  );
};
