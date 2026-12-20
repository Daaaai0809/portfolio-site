/** アイコンが未設定のときに使うデフォルトアイコン (web の public/ に置いた静的アセット) */
export const DEFAULT_ICON_PATH = "/images/default-icon.svg";

/** 使用技術の内容 (作成・編集で指定する項目) */
export type TechnologyContent = {
  /** 技術名 (一意) */
  name: string;
  /** アイコンの画像のキー。未設定は null (デフォルトアイコンを表示する) */
  iconKey: string | null;
};

/** 使用技術を組み立てる値 (repository が保存済みの値から作る) */
export type TechnologyProps = TechnologyContent & {
  /** UUID v7 */
  id: string;
  createdAt: Date;
  updatedAt: Date;
};

/** 使用技術 */
export class Technology {
  readonly #id: string;
  #name: string;
  #iconKey: string | null;
  readonly #createdAt: Date;
  readonly #updatedAt: Date;

  constructor(props: TechnologyProps) {
    this.#id = props.id;
    this.#name = props.name;
    this.#iconKey = props.iconKey;
    this.#createdAt = props.createdAt;
    this.#updatedAt = props.updatedAt;
  }

  get id(): string {
    return this.#id;
  }

  get name(): string {
    return this.#name;
  }
  set name(value: string) {
    this.#name = value;
  }

  get iconKey(): string | null {
    return this.#iconKey;
  }
  set iconKey(value: string | null) {
    this.#iconKey = value;
  }

  get createdAt(): Date {
    return this.#createdAt;
  }

  get updatedAt(): Date {
    return this.#updatedAt;
  }

  /** 内容 (作成・編集で指定する項目) */
  get content(): TechnologyContent {
    return { name: this.#name, iconKey: this.#iconKey };
  }
  set content(value: TechnologyContent) {
    this.name = value.name;
    this.iconKey = value.iconKey;
  }
}

/** 使用技術と、その技術を使った Product の件数 */
export type TechnologyWithProductCount = {
  technology: Technology;
  productCount: number;
};

/** 技術名がほかの使用技術と重複した (repository が保存時に投げる) */
export class DuplicateTechnologyNameError extends Error {
  constructor(readonly technologyName: string) {
    super(`技術名が重複しています: ${technologyName}`);
    this.name = "DuplicateTechnologyNameError";
  }
}
