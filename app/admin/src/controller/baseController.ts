import { appError, err, type Result } from "@portfolio/schema";

/**
 * Controller の基底クラス
 * 継承した Controller は各メソッドの処理を valid で包む
 * NOTE: アクセス制御は Cloudflare Access と middleware (Access の JWT の検証) で行うため、Controller では権限を確認しない
 */
export abstract class BaseController {
  /** 想定外の例外を INTERNAL_ERROR の Result に変換して処理を実行する */
  protected async valid<T>(callback: () => Promise<Result<T>>): Promise<Result<T>> {
    try {
      return await callback();
    } catch (e) {
      console.error(e);
      return err(appError("INTERNAL_ERROR", "予期しないエラーが発生しました"));
    }
  }
}
