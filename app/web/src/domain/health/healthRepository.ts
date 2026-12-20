/** 疎通確認の対象 (データの保存先) */
export interface IHealthRepository {
  /** 保存先に問い合わせる。応答しなければ例外を投げる */
  ping(): Promise<void>;
}
