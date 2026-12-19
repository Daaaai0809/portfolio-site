/** タグを組み立てる値 (repository が web から受け取った値から作る) */
export type TagProps = {
  /** UUID v7 */
  id: string;
  /** タグ名 (一意) */
  name: string;
  /** タグが付いているブログの件数 (下書きを含む) */
  blogCount: number;
  createdAt: Date;
  updatedAt: Date;
};

/** タグ */
export class Tag {
  readonly #id: string;
  #name: string;
  readonly #blogCount: number;
  readonly #createdAt: Date;
  readonly #updatedAt: Date;

  constructor(props: TagProps) {
    this.#id = props.id;
    this.#name = props.name;
    this.#blogCount = props.blogCount;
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

  /** タグが付いているブログの件数 (下書きを含む) */
  get blogCount(): number {
    return this.#blogCount;
  }

  get createdAt(): Date {
    return this.#createdAt;
  }

  get updatedAt(): Date {
    return this.#updatedAt;
  }
}
