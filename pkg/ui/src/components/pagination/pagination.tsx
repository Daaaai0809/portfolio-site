import { pageNumbers, pageRange } from "./page-numbers";
import * as styles from "./pagination.css";

export type PaginationProps = {
  /** いまのページ (1 始まり) */
  page: number;
  /** 1 ページの件数 */
  perPage: number;
  /** 全体の件数 */
  total: number;
  /** 全体のページ数 (0 件でも 1) */
  totalPages: number;
  /** ページ番号のリンク先の URL (検索条件などを保ったまま page だけを変えた URL を返す) */
  hrefFor: (page: number) => string;
  /** ナビゲーションのラベル (既定: ページ送り) */
  label?: string;
  /** 「N 件中 a–b 件」を出すか (既定: true) */
  showSummary?: boolean;
  className?: string;
};

/**
 * ページ送り (件数の表示と、前へ・ページ番号・次へのリンク)
 *
 * <a> のリンクだけで動くため、サーバーで描画するページ (island にしない) で使える。
 * hrefFor は関数のため、island の props には渡せない
 */
export const Pagination = ({
  page,
  perPage,
  total,
  totalPages,
  hrefFor,
  label = "ページ送り",
  showSummary = true,
  className,
}: PaginationProps) => {
  const { from, to } = pageRange({ page, perPage, total });
  const edge = (target: number, rel: "prev" | "next", ariaLabel: string, text: string) =>
    target < 1 || target > totalPages ? (
      // NOTE: 押せない前へ・次へはリンクにしない (href を持たない <a> は aria-disabled で無効の見た目にする)
      <a className={styles.link} aria-disabled="true" aria-label={ariaLabel}>
        {text}
      </a>
    ) : (
      <a className={styles.link} href={hrefFor(target)} aria-label={ariaLabel} rel={rel}>
        {text}
      </a>
    );

  return (
    <nav
      className={className ? `${styles.pagination} ${className}` : styles.pagination}
      aria-label={label}
    >
      {showSummary ? (
        <p className={styles.summary}>
          {total} 件中 {from}–{to} 件
        </p>
      ) : null}
      <ul className={styles.list}>
        <li>{edge(page - 1, "prev", "前のページ", "‹")}</li>
        {pageNumbers(page, totalPages).map((number, index) =>
          number === "gap" ? (
            // NOTE: 省略の位置はページ番号の並びから決まるため、index を key にする
            <li key={`gap-${index}`} className={styles.gap} aria-hidden="true">
              …
            </li>
          ) : (
            <li key={number}>
              <a
                className={styles.link}
                href={hrefFor(number)}
                aria-label={`${number} ページ目`}
                aria-current={number === page ? "page" : undefined}
              >
                {number}
              </a>
            </li>
          ),
        )}
        <li>{edge(page + 1, "next", "次のページ", "›")}</li>
      </ul>
    </nav>
  );
};
