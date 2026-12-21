import type { PublishStatus } from "@portfolio/schema";

/** Product に紐づく使用技術 */
export type ProductTechnology = {
  id: string;
  name: string;
  /** アイコンの配信 URL (未設定ならデフォルトアイコン) */
  iconUrl: string;
};

/** Product の内容 (作成・編集で指定する項目。編集はすべて置き換える) */
export type ProductContent = {
  title: string;
  /** 概要 (Markdown) */
  summary: string;
  /** サムネイルの画像のキー。未設定は null */
  thumbnailKey: string | null;
  status: PublishStatus;
  /** 紐付ける使用技術の ID */
  technologyIds: string[];
  /** 保存と同時に登録して紐付ける使用技術の名前 (同じ名前があれば web がそれに紐付ける) */
  newTechnologyNames: string[];
};

/** 一覧の項目 (概要を含まない) */
export type ProductSummary = {
  readonly id: string;
  readonly title: string;
  /** サムネイルの画像のキー。未設定は null */
  readonly thumbnailKey: string | null;
  /** サムネイルの配信 URL。未設定は null */
  readonly thumbnailUrl: string | null;
  readonly status: PublishStatus;
  /** 投稿日 (初回の公開日時)。null = 一度も公開していない */
  readonly publishedAt: Date | null;
  readonly views: number;
  /** 紐づく使用技術 (技術名の順) */
  readonly technologies: readonly ProductTechnology[];
  readonly createdAt: Date;
  /** 編集日 */
  readonly updatedAt: Date;
};

/** Product を組み立てる値 (repository が web から受け取った値から作る) */
export type ProductProps = Omit<ProductSummary, "technologies"> & {
  summary: string;
  technologies: ProductTechnology[];
};

/** Product (成果物) */
export class Product {
  readonly #id: string;
  #title: string;
  #summary: string;
  #thumbnailKey: string | null;
  readonly #thumbnailUrl: string | null;
  #status: PublishStatus;
  readonly #publishedAt: Date | null;
  readonly #views: number;
  #technologies: ProductTechnology[];
  #newTechnologyNames: string[] = [];
  readonly #createdAt: Date;
  readonly #updatedAt: Date;

  constructor(props: ProductProps) {
    this.#id = props.id;
    this.#title = props.title;
    this.#summary = props.summary;
    this.#thumbnailKey = props.thumbnailKey;
    this.#thumbnailUrl = props.thumbnailUrl;
    this.#status = props.status;
    this.#publishedAt = props.publishedAt;
    this.#views = props.views;
    this.#technologies = props.technologies;
    this.#createdAt = props.createdAt;
    this.#updatedAt = props.updatedAt;
  }

  get id(): string {
    return this.#id;
  }

  get title(): string {
    return this.#title;
  }
  set title(value: string) {
    this.#title = value;
  }

  get summary(): string {
    return this.#summary;
  }
  set summary(value: string) {
    this.#summary = value;
  }

  get thumbnailKey(): string | null {
    return this.#thumbnailKey;
  }
  set thumbnailKey(value: string | null) {
    this.#thumbnailKey = value;
  }

  /** サムネイルの配信 URL (web から受け取った値。キーを変えても保存し直すまで変わらない) */
  get thumbnailUrl(): string | null {
    return this.#thumbnailUrl;
  }

  get status(): PublishStatus {
    return this.#status;
  }
  set status(value: PublishStatus) {
    this.#status = value;
  }

  /** 投稿日 (初回の公開日時)。初めて公開したときに web (サービス層) が設定する */
  get publishedAt(): Date | null {
    return this.#publishedAt;
  }

  get views(): number {
    return this.#views;
  }

  /** 紐づく使用技術 (技術名の順) */
  get technologies(): ProductTechnology[] {
    return this.#technologies;
  }

  get createdAt(): Date {
    return this.#createdAt;
  }

  get updatedAt(): Date {
    return this.#updatedAt;
  }

  /** 内容 (作成・編集で指定する項目) */
  get content(): ProductContent {
    return {
      title: this.#title,
      summary: this.#summary,
      thumbnailKey: this.#thumbnailKey,
      status: this.#status,
      technologyIds: this.#technologies.map((technology) => technology.id),
      newTechnologyNames: this.#newTechnologyNames,
    };
  }
  /** 内容を置き換える。使用技術は ID だけを持ち、名前・アイコンは保存した結果から得る */
  set content(value: ProductContent) {
    this.title = value.title;
    this.summary = value.summary;
    this.thumbnailKey = value.thumbnailKey;
    this.status = value.status;
    this.#technologies = value.technologyIds.map(
      (id) =>
        this.#technologies.find((technology) => technology.id === id) ?? {
          id,
          name: "",
          iconUrl: "",
        },
    );
    this.#newTechnologyNames = value.newTechnologyNames;
  }
}
