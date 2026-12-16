import type { LinkCards } from "@portfolio/schema";
import { LinkCard } from "@portfolio/ui/components";
import { raw } from "hono/html";
import { splitLinkCards } from "../link-card";
import { markdownToHtml } from "../markdown-to-html";
import { markdownStyles } from "./markdown.css";

type MarkdownProps = {
  /** 変換元の Markdown */
  source: string;
  /**
   * 「URL だけの行」の URL ごとの OGP (extractLinkCardUrls で取り出した URL を、web のサービス層で取得したもの)
   * 渡さなかった URL も、URL / ホスト名だけのリンクカードで表示する
   */
  linkCards?: LinkCards;
  class?: string;
};

/**
 * Markdown を sanitize 済みの HTML に変換して描画する
 *
 * NOTE: 公開サイトと管理画面のプレビューで同じ変換結果になるよう、どちらもこのコンポーネントを使う。
 *       スタイルは styles エントリ (@portfolio/markdown/styles) を app の CSS のエントリから import して読み込む
 */
export const Markdown = ({ source, linkCards, class: className }: MarkdownProps) => (
  <div class={className ? `${markdownStyles.content} ${className}` : markdownStyles.content}>
    {splitLinkCards(markdownToHtml(source)).map((segment) =>
      segment.type === "html" ? (
        // NOTE: markdownToHtml は rehype-sanitize で許可リストを通した HTML のみを返す
        raw(segment.html)
      ) : (
        <LinkCard {...linkCards?.[segment.url]} url={segment.url} class={markdownStyles.linkCard} />
      ),
    )}
  </div>
);
