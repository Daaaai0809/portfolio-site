/** 要約する記事 */
export type BlogSummarySource = {
  title: string;
  /** 本文 (Markdown) */
  body: string;
};

/** 記事の要約の生成 */
export interface IBlogSummarizer {
  /** 記事の要約 (改行を含まないプレーンテキスト) を生成する。生成できなければ例外を投げる */
  summarize(source: BlogSummarySource): Promise<string>;
}
