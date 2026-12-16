import { markdownToHtml } from "../markdown-to-html";
import { markdownStyles } from "./markdown.css";

type MarkdownProps = {
  /** 変換元の Markdown */
  source: string;
  class?: string;
};

/**
 * Markdown を sanitize 済みの HTML に変換して描画する
 *
 * NOTE: 公開サイトと管理画面のプレビューで同じ変換結果になるよう、どちらもこのコンポーネントを使う。
 *       スタイルは styles エントリ (@portfolio/markdown/styles) を app の CSS のエントリから import して読み込む
 */
export const Markdown = ({ source, class: className }: MarkdownProps) => (
  <div
    class={className ? `${markdownStyles.content} ${className}` : markdownStyles.content}
    // NOTE: markdownToHtml は rehype-sanitize で許可リストを通した HTML のみを返す
    dangerouslySetInnerHTML={{ __html: markdownToHtml(source) }}
  />
);
