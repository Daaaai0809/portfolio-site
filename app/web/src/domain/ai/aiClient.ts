/** 生成 AI のクライアント。用途 (要約など) ごとの指示は、実体の側が持つ */
export interface IAiClient<Input> {
  /** 入力からテキストを生成する。生成できなければ例外を投げる */
  generate(input: Input): Promise<string>;
}
