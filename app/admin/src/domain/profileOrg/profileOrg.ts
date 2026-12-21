/** 現在の所属を組み立てる値 (repository が web から受け取った値から作る) */
export type ProfileOrgProps = {
  /** 現在の所属。空は未登録と同じ扱い (公開サイトの Home には何も表示しない) */
  currentOrg: string;
  /** 最後に保存した日時。未登録は null */
  updatedAt: Date | null;
};

/** 公開サイトの Home の About に表示する現在の所属 (1 件だけ持つ) */
export class ProfileOrg {
  #currentOrg: string;
  readonly #updatedAt: Date | null;

  constructor(props: ProfileOrgProps) {
    this.#currentOrg = props.currentOrg;
    this.#updatedAt = props.updatedAt;
  }

  get currentOrg(): string {
    return this.#currentOrg;
  }
  set currentOrg(value: string) {
    this.#currentOrg = value;
  }

  get updatedAt(): Date | null {
    return this.#updatedAt;
  }
}
