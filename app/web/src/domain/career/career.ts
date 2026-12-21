/** アイコンが未設定のときに使うデフォルトアイコン (web の public/ に置いた静的アセット) */
export const DEFAULT_IMAGE_PATH = "/images/default-icon.svg";

/** 経歴の内容 (作成・編集で指定する項目) */
export type CareerContent = {
  /** アイコンの画像のキー。未設定は null (デフォルトアイコンを表示する) */
  iconKey: string | null;
  /** 所属していた組織名 */
  organization: string;
  /** 組織内での部署・所属名 */
  department: string | null;
  /** 概要 */
  summary: string | null;
  /** 開始日 (YYYY-MM-DD) */
  startDate: string;
  /** 終了日 (YYYY-MM-DD)。null = 現在所属中 */
  endDate: string | null;
};

/** 経歴を組み立てる値 (repository が保存済みの値から作る) */
export type CareerProps = CareerContent & {
  /** UUID v7 */
  id: string;
  /** 表示順 (0 始まり。小さいほど先に表示する) */
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
};

/** 経歴 */
export class Career {
  readonly #id: string;
  #iconKey: string | null;
  #organization: string;
  #department: string | null;
  #summary: string | null;
  #startDate: string;
  #endDate: string | null;
  #sortOrder: number;
  readonly #createdAt: Date;
  readonly #updatedAt: Date;

  constructor(props: CareerProps) {
    this.#id = props.id;
    this.#iconKey = props.iconKey;
    this.#organization = props.organization;
    this.#department = props.department;
    this.#summary = props.summary;
    this.#startDate = props.startDate;
    this.#endDate = props.endDate;
    this.#sortOrder = props.sortOrder;
    this.#createdAt = props.createdAt;
    this.#updatedAt = props.updatedAt;
  }

  get id(): string {
    return this.#id;
  }

  get iconKey(): string | null {
    return this.#iconKey;
  }
  set iconKey(value: string | null) {
    this.#iconKey = value;
  }

  get organization(): string {
    return this.#organization;
  }
  set organization(value: string) {
    this.#organization = value;
  }

  get department(): string | null {
    return this.#department;
  }
  set department(value: string | null) {
    this.#department = value;
  }

  get summary(): string | null {
    return this.#summary;
  }
  set summary(value: string | null) {
    this.#summary = value;
  }

  get startDate(): string {
    return this.#startDate;
  }
  set startDate(value: string) {
    this.#startDate = value;
  }

  get endDate(): string | null {
    return this.#endDate;
  }
  set endDate(value: string | null) {
    this.#endDate = value;
  }

  get sortOrder(): number {
    return this.#sortOrder;
  }
  set sortOrder(value: number) {
    this.#sortOrder = value;
  }

  get createdAt(): Date {
    return this.#createdAt;
  }

  get updatedAt(): Date {
    return this.#updatedAt;
  }

  /** 内容 (作成・編集で指定する項目) */
  get content(): CareerContent {
    return {
      iconKey: this.#iconKey,
      organization: this.#organization,
      department: this.#department,
      summary: this.#summary,
      startDate: this.#startDate,
      endDate: this.#endDate,
    };
  }
  set content(value: CareerContent) {
    this.iconKey = value.iconKey;
    this.organization = value.organization;
    this.department = value.department;
    this.summary = value.summary;
    this.startDate = value.startDate;
    this.endDate = value.endDate;
  }

  /** 現在所属中か (終了日が未設定) */
  get isCurrent(): boolean {
    return this.#endDate === null;
  }
}
