/** 保存済みの本文 (ブログの本文・Product の概要。下書きを含む) からのメディアの参照 */
export interface IMediaReferenceRepository {
  /** 渡したキーのうち、いずれかの本文から参照されているものを返す */
  findReferencedKeys(keys: string[]): Promise<string[]>;
}
