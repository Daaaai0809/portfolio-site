/** 生成した OGP 画像の保存先 (キャッシュ)。キーは画像のパス (blogOgImagePath / productOgImagePath) */
export interface IOgImageCache {
  /** 保存した画像を返す。なければ undefined */
  find(path: string): Promise<Uint8Array<ArrayBuffer> | undefined>;
  /** 画像を保存する */
  save(path: string, image: Uint8Array<ArrayBuffer>): Promise<void>;
}
