import type {} from "void";

declare module "void" {
  interface CloudBindings {
    // NOTE: worker.vars は c.env に型が付かないため手で宣言する
    /** R2 のカスタムドメイン (CDN) のベース URL。画像の配信 URL はこれとオブジェクトキーを結合して生成する */
    ASSETS_BASE_URL: string;
    /** Workers AI を呼び出すときに介する AI Gateway の ID */
    AI_GATEWAY_ID: string;
  }
}
