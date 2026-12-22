import type { PublishStatus } from "@portfolio/schema";
import type { ProductThumbnail } from "./thumbnail";

/** Product の内容 (作成・編集で指定する項目) */
export type ProductContent = {
  /** 成果物名 */
  title: string;
  /** 概要 (Markdown) */
  summary: string;
  /** サムネイル (表示順) */
  thumbnails: ProductThumbnail[];
  status: PublishStatus;
  /** 紐付ける使用技術の ID */
  technologyIds: string[];
};

/** Product に紐づく使用技術 */
export type ProductTechnology = {
  id: string;
  name: string;
  /** アイコンの画像のキー。未設定は null */
  iconKey: string | null;
};

/** Product の保存と同時に登録する使用技術 (新しい技術名) */
export type TechnologyToRegister = {
  /** 登録するときの ID (UUID v7)。同じ名前の使用技術がすでにあれば使わない */
  id: string;
  name: string;
};

/** Product を組み立てる値 (repository が保存済みの値から作る) */
export type ProductProps = Omit<ProductContent, "technologyIds"> & {
  /** UUID v7 */
  id: string;
  /** 投稿日 (初回の公開日時)。null = 一度も公開していない */
  publishedAt: Date | null;
  /** 閲覧数 */
  views: number;
  /** 紐づく使用技術 (技術名の順) */
  technologies: ProductTechnology[];
  createdAt: Date;
  /** 編集日 */
  updatedAt: Date;
};

/** Product (成果物) */
export class Product {
  readonly #id: string;
  #title: string;
  #summary: string;
  #thumbnails: ProductThumbnail[];
  #status: PublishStatus;
  #publishedAt: Date | null;
  readonly #views: number;
  #technologyIds: string[];
  readonly #technologies: ProductTechnology[];
  readonly #createdAt: Date;
  readonly #updatedAt: Date;

  constructor(props: ProductProps) {
    this.#id = props.id;
    this.#title = props.title;
    this.#summary = props.summary;
    this.#thumbnails = props.thumbnails;
    this.#status = props.status;
    this.#publishedAt = props.publishedAt;
    this.#views = props.views;
    this.#technologies = props.technologies;
    this.#technologyIds = props.technologies.map((technology) => technology.id);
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

  /** サムネイル (表示順) */
  get thumbnails(): ProductThumbnail[] {
    return this.#thumbnails;
  }
  set thumbnails(value: ProductThumbnail[]) {
    this.#thumbnails = value;
  }

  /** 1 枚だけ表示するとき (一覧など) に使うサムネイル。先頭の画像 */
  get primaryThumbnail(): ProductThumbnail | undefined {
    return this.#thumbnails[0];
  }

  get status(): PublishStatus {
    return this.#status;
  }
  /** 公開状態を変える。初めて公開するときは、その日時を投稿日にする (下書きに戻して公開し直しても変えない) */
  set status(value: PublishStatus) {
    this.#status = value;
    if (value === "published" && this.#publishedAt === null) this.#publishedAt = new Date();
  }

  get isPublished(): boolean {
    return this.#status === "published";
  }

  /** 投稿日 (初回の公開日時)。下書きに戻しても変わらない */
  get publishedAt(): Date | null {
    return this.#publishedAt;
  }

  get views(): number {
    return this.#views;
  }

  /** 紐づく使用技術 (保存済みの値。内容を変えても、保存し直すまで変わらない) */
  get technologies(): ProductTechnology[] {
    return this.#technologies;
  }

  /** 紐付ける使用技術の ID */
  get technologyIds(): string[] {
    return this.#technologyIds;
  }
  set technologyIds(value: string[]) {
    this.#technologyIds = value;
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
      thumbnails: this.#thumbnails,
      status: this.#status,
      technologyIds: this.#technologyIds,
    };
  }

  set content(value: ProductContent) {
    this.title = value.title;
    this.summary = value.summary;
    this.thumbnails = value.thumbnails;
    this.status = value.status;
    this.technologyIds = value.technologyIds;
  }
}

/** 新しく作る Product の値。公開状態で作るなら、作成した日時を投稿日にする */
export type NewProduct = ProductContent & {
  publishedAt: Date | null;
};

export const newProduct = (content: ProductContent, now: Date): NewProduct => ({
  ...content,
  publishedAt: content.status === "published" ? now : null,
});

/** 指定した使用技術の中に存在しないものがあった (repository が保存時に投げる) */
export class UnknownTechnologyError extends Error {
  constructor() {
    super("存在しない使用技術が指定されました");
    this.name = "UnknownTechnologyError";
  }
}

/** 登録済みのサムネイルが、呼び出し側の確認したものから変わっていた (repository が保存時に投げる) */
export class ThumbnailsChangedError extends Error {
  constructor() {
    super("登録済みのサムネイルが変更されています");
    this.name = "ThumbnailsChangedError";
  }
}
