// NOTE: Markdown コンポーネント用の CSS をまとめたクライアントのエントリ。
//       HonoX は Server Component が import した CSS を配信しないため、各 app の client の input からこのモジュールを読み込み、
//       MarkdownStyles で <link> する
import "katex/dist/katex.min.css";
import "./component/markdown.css";
