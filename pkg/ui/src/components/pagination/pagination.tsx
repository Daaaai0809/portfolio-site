import type { ComponentProps, ComponentType } from "react";
import { pageNumbers, pageRange, showsPageLinks } from "./page-numbers";
import * as styles from "./pagination.css";

/** ページへのリンクに使うコンポーネント (既定は <a>。SPA のルーターの Link なども渡せる) */
export type PaginationLinkComponent = ComponentType<
  Omit<ComponentProps<"a">, "href"> & { href: string }
>;

export type PaginationProps = {
  /** いまのページ (1 始まり) */
  page: number;
  /** 全ページ数 (0 件でも 1) */
  totalPages: number;
  /** ページ番号の URL */
  hrefFor: (page: number) => string;
  /** 全件数。perPage とあわせて渡すと「N 件中 a–b 件」を表示する */
  total?: number;
  /** 1 ページの件数 */
  perPage?: number;
  /** いまのページの前後に並べるページ番号の数 (既定: 2) */
  siblings?: number;
  /** ナビゲーションの名前 (読み上げ用。既定: ページ送り) */
  label?: string;
  linkComponent?: PaginationLinkComponent;
  className?: string;
};

const PlainLink: PaginationLinkComponent = (props) => <a {...props} />;

/**
 * ページ送り (件数の表示と、前へ・ページ番号・次へのリンク)
 *
 * - 先頭・末尾・いまのページの前後のページ番号を並べ、間は "…" で省略する
 * - リンクで移るため、JavaScript がなくても動く (検索条件は hrefFor で URL に含める)
 * - 1 ページしかないときは、ページ番号のリンクを出さない (件数の表示だけにする)。
 *   ただし、いまのページが範囲外 (全ページ数より後ろ) のときは、残っているページへ戻れるようにリンクを出す
 */
export const Pagination = ({
  page,
  totalPages,
  hrefFor,
  total,
  perPage,
  siblings,
  label = "ページ送り",
  linkComponent: Link = PlainLink,
  className,
}: PaginationProps) => {
  const range =
    total !== undefined && perPage !== undefined ? pageRange(page, perPage, total) : null;
  const Edge = ({ target, name, text }: { target: number; name: string; text: string }) =>
    target < 1 || target > totalPages ? (
      <span className={styles.link} aria-disabled="true" aria-label={name}>
        {text}
      </span>
    ) : (
      <Link
        className={styles.link}
        href={hrefFor(target)}
        aria-label={name}
        rel={target < page ? "prev" : "next"}
      >
        {text}
      </Link>
    );
  return (
    <nav className={[styles.nav, className].filter(Boolean).join(" ")} aria-label={label}>
      {range && total !== undefined ? (
        <p className={styles.summary}>
          {total} 件中 {range.from}–{range.to} 件
        </p>
      ) : null}
      {showsPageLinks(page, totalPages) ? (
        <ul className={styles.list}>
          <li>
            <Edge target={page - 1} name="前のページ" text="‹" />
          </li>
          {pageNumbers(page, totalPages, siblings).map((number, index) =>
            number === "gap" ? (
              // NOTE: 省略の位置はページ番号の並びから決まるため、index を key にする
              <li key={`gap-${index}`} className={styles.gap} aria-hidden="true">
                …
              </li>
            ) : (
              <li key={number}>
                <Link
                  className={styles.link}
                  href={hrefFor(number)}
                  aria-label={`${number} ページ目`}
                  aria-current={number === page ? "page" : undefined}
                >
                  {String(number)}
                </Link>
              </li>
            ),
          )}
          <li>
            <Edge target={page + 1} name="次のページ" text="›" />
          </li>
        </ul>
      ) : null}
    </nav>
  );
};
