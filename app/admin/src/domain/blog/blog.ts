import type { PublishStatus } from "@portfolio/schema";

/** ブログに付いているタグ */
export type BlogTag = {
  id: string;
  name: string;
};

/** ブログの内容 (作成・編集で指定する項目。編集はすべて置き換える) */
export type BlogContent = {
  title: string;
  /** 本文 (Markdown) */
  body: string;
  status: PublishStatus;
  /** 付けるタグの ID */
  tagIds: string[];
};

/** 一覧の項目 (本文を含まない) */
export type BlogSummary = {
  readonly id: string;
  readonly title: string;
  /** AI で生成した要約。null = まだ生成していない */
  readonly summary: string | null;
  readonly status: PublishStatus;
  /** 投稿日 (初回の公開日時)。null = 一度も公開していない */
  readonly publishedAt: Date | null;
  readonly views: number;
  /** 付いているタグ (タグ名の順) */
  readonly tags: readonly BlogTag[];
  readonly createdAt: Date;
  /** 編集日 */
  readonly updatedAt: Date;
};

/** ブログを組み立てる値 (repository が web から受け取った値から作る) */
export type BlogProps = Omit<BlogSummary, "tags"> & {
  body: string;
  tags: BlogTag[];
};

/** ブログ */
export class Blog {
  readonly #id: string;
  #title: string;
  readonly #summary: string | null;
  #body: string;
  #status: PublishStatus;
  readonly #publishedAt: Date | null;
  readonly #views: number;
  #tags: BlogTag[];
  readonly #createdAt: Date;
  readonly #updatedAt: Date;

  constructor(props: BlogProps) {
    this.#id = props.id;
    this.#title = props.title;
    this.#summary = props.summary;
    this.#body = props.body;
    this.#status = props.status;
    this.#publishedAt = props.publishedAt;
    this.#views = props.views;
    this.#tags = props.tags;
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

  /** AI で生成した要約。公開したときに web (サービス層) が生成する。null = まだ生成していない */
  get summary(): string | null {
    return this.#summary;
  }

  get body(): string {
    return this.#body;
  }
  set body(value: string) {
    this.#body = value;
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

  /** 付いているタグ (タグ名の順) */
  get tags(): BlogTag[] {
    return this.#tags;
  }

  get createdAt(): Date {
    return this.#createdAt;
  }

  get updatedAt(): Date {
    return this.#updatedAt;
  }

  /** 内容 (作成・編集で指定する項目) */
  get content(): BlogContent {
    return {
      title: this.#title,
      body: this.#body,
      status: this.#status,
      tagIds: this.#tags.map((tag) => tag.id),
    };
  }
  /** 内容を置き換える。タグは ID だけを持ち、名前は保存した結果から得る */
  set content(value: BlogContent) {
    this.title = value.title;
    this.body = value.body;
    this.status = value.status;
    this.#tags = value.tagIds.map((id) => ({
      id,
      name: this.#tags.find((tag) => tag.id === id)?.name ?? "",
    }));
  }
}
