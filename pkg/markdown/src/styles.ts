// NOTE: Markdown コンポーネント用の CSS をまとめたクライアントのエントリ。
//       HonoX は Server Component が import した CSS を配信しないため、各 app の CSS のエントリ (/app/style.ts) から import し、
//       @portfolio/ui の <Stylesheet> で <link> する
import "katex/dist/katex.min.css";
import "./component/markdown.css";
