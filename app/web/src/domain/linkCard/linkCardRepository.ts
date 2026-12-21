import type { LinkCard } from "./linkCard";

/** リンク先のページの情報 (OGP) の取得元 */
export interface ILinkCardRepository {
  /** URL のページの OGP を取得する。取得できなければ null */
  findByUrl(url: string): Promise<LinkCard | null>;
}
