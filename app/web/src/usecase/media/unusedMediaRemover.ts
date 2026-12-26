import { ok, type Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import {
  BODY_MEDIA_PREFIXES,
  findRemovedMediaKeys,
  isBodyMediaKey,
} from "../../domain/media/bodyMedia";
import type { IMediaReferenceRepository } from "../../domain/media/mediaReferenceRepository";
import type { IStorage } from "../../domain/storage/storage";
import type { RemovedMediaOutput } from "./output";

/** アップロードしてから、使われていないものとして片付けるまでの猶予 (7 日)。編集中でまだ保存していないメディアを消さないため */
const UNUSED_MEDIA_GRACE_PERIOD = 7 * 24 * 60 * 60 * 1000;

/** 1 回のクエリで参照を確かめるキーの数 */
const REFERENCE_LOOKUP_SIZE = 100;

export interface IUnusedMediaRemover {
  /**
   * 本文から外されたメディアを保存先から削除する。ほかのブログ・Product の本文から参照されているものは残す
   * 本文の保存・削除が済んでから呼び出す (保存済みの本文に参照が残っていないかを確かめるため)
   * NOTE: 本文の保存・削除はすでに済んでいるため、失敗しても例外を投げない (メディアが残るだけ)
   * @param before 編集・削除する前の本文
   * @param after 編集した後の本文。記事ごと削除したときは省略する
   */
  removeUnused(before: string, after?: string): Promise<void>;
  /**
   * 保存先にある本文のメディアのうち、アップロードから 7 日以上経ち、どの本文からも参照されていないものをすべて削除する
   * (アップロードしたまま本文を保存しなかったもの・removeUnused で削除に失敗したもの)
   */
  removeAllUnused(now: Date): Promise<Result<RemovedMediaOutput>>;
}

@injectable()
export class UnusedMediaRemover implements IUnusedMediaRemover {
  constructor(
    @inject(TOKENS.MEDIA_REFERENCE_REPOSITORY)
    private readonly references: IMediaReferenceRepository,
    @inject(TOKENS.STORAGE) private readonly storage: IStorage,
  ) {}

  async removeUnused(before: string, after = ""): Promise<void> {
    const removed = findRemovedMediaKeys(before, after);
    if (removed.length === 0) return;

    let referenced: Set<string>;
    try {
      referenced = new Set(await this.references.findReferencedKeys(removed));
    } catch (e) {
      // NOTE: 参照の有無が分からないまま削除すると、使用中のメディアを消すおそれがあるため何も削除しない
      console.warn("本文のメディアの参照を確認できませんでした", removed, e);
      return;
    }
    await this.deleteAll(removed.filter((key) => !referenced.has(key)));
  }

  async removeAllUnused(now: Date): Promise<Result<RemovedMediaOutput>> {
    // NOTE: 参照を確認している間にアップロードされたものを対象にしないよう、先に一覧を取得する
    const files = (
      await Promise.all(BODY_MEDIA_PREFIXES.map((prefix) => this.storage.list(prefix)))
    ).flat();
    const expired = now.getTime() - UNUSED_MEDIA_GRACE_PERIOD;
    const candidates = files
      .filter(({ key, uploadedAt }) => isBodyMediaKey(key) && uploadedAt.getTime() <= expired)
      .map(({ key }) => key);

    // NOTE: すべての参照を確認し終えてから削除する。途中で確認に失敗したら例外になり、何も削除しない
    const unused: string[] = [];
    for (let i = 0; i < candidates.length; i += REFERENCE_LOOKUP_SIZE) {
      const keys = candidates.slice(i, i + REFERENCE_LOOKUP_SIZE);
      const referenced = new Set(await this.references.findReferencedKeys(keys));
      unused.push(...keys.filter((key) => !referenced.has(key)));
    }
    const deleted = await this.deleteAll(unused);
    return ok({ deleted, failed: unused.length - deleted });
  }

  /** 並列に削除し、削除できた件数を返す。一部の削除に失敗しても、残りは削除する */
  private async deleteAll(keys: string[]): Promise<number> {
    const results = await Promise.all(
      keys.map(async (key) => {
        try {
          await this.storage.delete(key);
          return true;
        } catch (e) {
          console.warn("本文のメディアの削除に失敗しました", key, e);
          return false;
        }
      }),
    );
    return results.filter(Boolean).length;
  }
}
