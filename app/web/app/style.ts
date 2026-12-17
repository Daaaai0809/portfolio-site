// NOTE: app の CSS をまとめたクライアントのエントリ。
//       HonoX は Server Component が import した CSS を配信しないため、client の input からこのモジュールを読み込み、
//       _renderer.tsx の <Stylesheet> で <link> する
import "@portfolio/ui/styles";
import "@portfolio/markdown/styles";

// NOTE: app 配下の vanilla-extract のスタイル (routes / islands / middleware が import する *.css.ts) をすべて含める
import.meta.glob("./**/*.css.ts", { eager: true });
