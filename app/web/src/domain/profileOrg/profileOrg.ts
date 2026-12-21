/** 現在の所属を組み立てる値 (repository が保存済みの値から作る) */
export type ProfileOrgProps = {
  /** 現在の所属。空は未登録と同じ扱い (Home には何も表示しない) */
  currentOrg: string;
  updatedAt: Date;
};

/** Home の About に表示する現在の所属 (1 件だけ持つ) */
export class ProfileOrg {
  #currentOrg: string;
  readonly #updatedAt: Date;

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

  get updatedAt(): Date {
    return this.#updatedAt;
  }
}
