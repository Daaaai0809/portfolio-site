/** タグを組み立てる値 (repository が保存済みの値から作る) */
export type TagProps = {
  /** UUID v7 */
  id: string;
  /** タグ名 (一意) */
  name: string;
  createdAt: Date;
  updatedAt: Date;
};

/** タグ */
export class Tag {
  readonly #id: string;
  #name: string;
  readonly #createdAt: Date;
  readonly #updatedAt: Date;

  constructor(props: TagProps) {
    this.#id = props.id;
    this.#name = props.name;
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

  get createdAt(): Date {
    return this.#createdAt;
  }

  get updatedAt(): Date {
    return this.#updatedAt;
  }
}

/** タグと、そのタグが付いたブログの件数 */
export type TagWithBlogCount = {
  tag: Tag;
  blogCount: number;
};

/** タグ名がほかのタグと重複した (repository が保存時に投げる) */
export class DuplicateTagNameError extends Error {
  constructor(readonly tagName: string) {
    super(`タグ名が重複しています: ${tagName}`);
    this.name = "DuplicateTagNameError";
  }
}
