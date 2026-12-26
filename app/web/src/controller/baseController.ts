import { appError, err, type Result } from "@portfolio/schema";

/**
 * Controller の呼び出し元
 * - public: 公開サイト (HonoX のルート)
 * - admin: AdminService (RPC)。admin Worker から Service Binding 経由でのみ呼ばれる
 * - scheduled: 定期実行 (crons/)
 */
export type Audience = "public" | "admin" | "scheduled";

/** メソッドごとに、呼び出せる呼び出し元の一覧 */
export type Permissions<M extends string> = Readonly<Record<M, readonly Audience[]>>;

/**
 * Controller の基底クラス
 * 継承した Controller は constructor で権限の対応表を渡し、各メソッドの処理を valid で包む
 */
export abstract class BaseController<M extends string> {
  protected constructor(
    /** この Controller を初期化した呼び出し元 (DI コンテナの作成時に決まる) */
    protected readonly audience: Audience,
    /** メソッドごとの権限の対応表。メソッドを追加したら必ず追記する (書き忘れは型エラーになる) */
    protected readonly permissions: Permissions<M>,
  ) {}

  /**
   * 呼び出し元がメソッドを呼べるか確かめてから処理を実行する
   * - 呼べなければ FORBIDDEN を返す (処理は実行しない)
   * - 想定外の例外は INTERNAL_ERROR の Result に変換する (RPC では Error の独自プロパティが落ちるため)
   */
  protected valid<T>(method: M, callback: () => Promise<Result<T>>): Promise<Result<T>> {
    if (!this.permissions[method].includes(this.audience)) {
      return Promise.resolve(err(appError("FORBIDDEN", "この操作は実行できません")));
    }
    return this.run(callback);
  }

  /** 想定外の例外を INTERNAL_ERROR の Result に変換する (Workers RPC では Error の独自プロパティが落ちるため、例外を投げずに Result で返す) */
  private async run<T>(callback: () => Promise<Result<T>>): Promise<Result<T>> {
    try {
      return await callback();
    } catch (e) {
      console.error(e);
      return err(appError("INTERNAL_ERROR", "予期しないエラーが発生しました"));
    }
  }
}
