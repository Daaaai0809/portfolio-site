import type { PublishStatus } from "@portfolio/schema";

/** ブログの内容 (作成・編集で指定する項目) */
export type BlogContent = {
  title: string;
  /** 本文 (Markdown) */
  body: string;
  status: PublishStatus;
  /** 付けるタグの ID */
  tagIds: string[];
};

/** 要約の元にする内容 */
export type BlogSummarySource = Pick<BlogContent, "title" | "body">;

/** ブログに付いているタグ */
export type BlogTag = {
  id: string;
  name: string;
};

/** ブログを組み立てる値 (repository が保存済みの値から作る) */
export type BlogProps = Omit<BlogContent, "tagIds"> & {
  /** UUID v7 */
  id: string;
  /** 本文の要約。null = まだ生成していない */
  summary: string | null;
  /** 投稿日 (初回の公開日時)。null = 一度も公開していない */
  publishedAt: Date | null;
  /** 閲覧数 */
  views: number;
  /** 付いているタグ (タグ名の順) */
  tags: BlogTag[];
  createdAt: Date;
  /** 編集日 */
  updatedAt: Date;
};

/** ブログ */
export class Blog {
  readonly #id: string;
  #title: string;
  #body: string;
  #summary: string | null;
  #status: PublishStatus;
  #publishedAt: Date | null;
  readonly #views: number;
  #tagIds: string[];
  readonly #tags: BlogTag[];
  readonly #createdAt: Date;
  readonly #updatedAt: Date;

  constructor(props: BlogProps) {
    this.#id = props.id;
    this.#title = props.title;
    this.#body = props.body;
    this.#summary = props.summary;
    this.#status = props.status;
    this.#publishedAt = props.publishedAt;
    this.#views = props.views;
    this.#tags = props.tags;
    this.#tagIds = props.tags.map((tag) => tag.id);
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

  get body(): string {
    return this.#body;
  }
  /** 本文を変える。内容が変わったら、古い本文の要約を捨てる */
  set body(value: string) {
    if (value !== this.#body) this.#summary = null;
    this.#body = value;
  }

  /** 本文の要約。null = まだ生成していない */
  get summary(): string | null {
    return this.#summary;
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

  /** 付いているタグ (保存済みの値。内容を変えても、保存し直すまで変わらない) */
  get tags(): BlogTag[] {
    return this.#tags;
  }

  /** 付けるタグの ID */
  get tagIds(): string[] {
    return this.#tagIds;
  }
  set tagIds(value: string[]) {
    this.#tagIds = value;
  }

  get createdAt(): Date {
    return this.#createdAt;
  }

  get updatedAt(): Date {
    return this.#updatedAt;
  }

  /** 内容 (作成・編集で指定する項目) */
  get content(): BlogContent {
    return { title: this.#title, body: this.#body, status: this.#status, tagIds: this.#tagIds };
  }

  set content(value: BlogContent) {
    this.title = value.title;
    this.body = value.body;
    this.status = value.status;
    this.tagIds = value.tagIds;
  }
}

/** 新しく作るブログの値。公開状態で作るなら、作成した日時を投稿日にする */
export type NewBlog = BlogContent & {
  publishedAt: Date | null;
};

export const newBlog = (content: BlogContent, now: Date): NewBlog => ({
  ...content,
  publishedAt: content.status === "published" ? now : null,
});

/** 指定したタグの中に存在しないものがあった (repository が保存時に投げる) */
export class UnknownTagError extends Error {
  constructor() {
    super("存在しないタグが指定されました");
    this.name = "UnknownTagError";
  }
}
