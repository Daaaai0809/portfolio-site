/** リンクカードを組み立てる値 (repository が取得した OGP から作る) */
export type LinkCardProps = {
  /** リンク先 (本文に書かれた URL) */
  url: string;
  title?: string;
  description?: string;
  /** OGP 画像の URL */
  image?: string;
  siteName?: string;
  /** 読み込めるファビコンの URL。null: 読み込めるファビコンがない (確認済み) */
  favicon: string | null;
};

/** Markdown の「URL だけの行」をカードで表示するための、リンク先のページの情報 (OGP) */
export class LinkCard {
  readonly #url: string;
  readonly #title: string | undefined;
  readonly #description: string | undefined;
  readonly #image: string | undefined;
  readonly #siteName: string | undefined;
  readonly #favicon: string | null;

  constructor(props: LinkCardProps) {
    this.#url = props.url;
    this.#title = props.title;
    this.#description = props.description;
    this.#image = props.image;
    this.#siteName = props.siteName;
    this.#favicon = props.favicon;
  }

  /**
   * OGP を取得できなかったリンクのカード (URL だけを表示する)
   * NOTE: ファビコンは確認していないため null にする (サーバーで描画するため、読み込めない画像を出さない)
   */
  static urlOnly(url: string): LinkCard {
    return new LinkCard({ url, favicon: null });
  }

  get url(): string {
    return this.#url;
  }

  get title(): string | undefined {
    return this.#title;
  }

  get description(): string | undefined {
    return this.#description;
  }

  get image(): string | undefined {
    return this.#image;
  }

  get siteName(): string | undefined {
    return this.#siteName;
  }

  get favicon(): string | null {
    return this.#favicon;
  }
}
