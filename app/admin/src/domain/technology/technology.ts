/** 使用技術の内容 (作成・編集で指定する項目) */
export type TechnologyContent = {
  /** 技術名 (一意) */
  name: string;
  /** アイコンの画像のキー。未設定は null */
  iconKey: string | null;
};

/** 使用技術を組み立てる値 (repository が web から受け取った値から作る) */
export type TechnologyProps = TechnologyContent & {
  /** UUID v7 */
  id: string;
  /** アイコンの配信 URL (未設定ならデフォルトアイコン) */
  iconUrl: string;
  /** この技術を使った Product の件数 (下書きを含む) */
  productCount: number;
  createdAt: Date;
  updatedAt: Date;
};

/** 使用技術 */
export class Technology {
  readonly #id: string;
  #name: string;
  #iconKey: string | null;
  readonly #iconUrl: string;
  readonly #productCount: number;
  readonly #createdAt: Date;
  readonly #updatedAt: Date;

  constructor(props: TechnologyProps) {
    this.#id = props.id;
    this.#name = props.name;
    this.#iconKey = props.iconKey;
    this.#iconUrl = props.iconUrl;
    this.#productCount = props.productCount;
    this.#createdAt = props.createdAt;
    this.#updatedAt = props.updatedAt;
  }

  get id(): string {
    return this.#id;
  }

  get name(): string {
    return this.#name;
  }

  get iconKey(): string | null {
    return this.#iconKey;
  }

  /** アイコンの配信 URL (未設定ならデフォルトアイコン)。保存し直すまで、変更前のアイコンの URL のまま */
  get iconUrl(): string {
    return this.#iconUrl;
  }

  /** この技術を使った Product の件数 (下書きを含む) */
  get productCount(): number {
    return this.#productCount;
  }

  get createdAt(): Date {
    return this.#createdAt;
  }

  get updatedAt(): Date {
    return this.#updatedAt;
  }

  /** 作成・編集で指定する項目 */
  get content(): TechnologyContent {
    return { name: this.#name, iconKey: this.#iconKey };
  }
  set content(value: TechnologyContent) {
    this.#name = value.name;
    this.#iconKey = value.iconKey;
  }
}
