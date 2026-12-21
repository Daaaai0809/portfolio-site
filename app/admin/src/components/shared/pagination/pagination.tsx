import type { Paginated } from "@portfolio/schema";
import { type LinkComponent, PlainLink } from "../../link";
import * as styles from "../../../styles/contents.css";

export type PaginationProps = {
  page: Pick<Paginated<unknown>, "page" | "perPage" | "total" | "totalPages">;
  /** ページ番号の URL */
  hrefFor: (page: number) => string;
  linkComponent?: LinkComponent;
};

/** 表示するページ番号 (先頭・末尾・いまのページの前後 2 つ。間は省略する) */
const pageNumbers = (current: number, total: number): (number | "gap")[] => {
  const pages = new Set([1, total]);
  for (let page = current - 2; page <= current + 2; page++) {
    if (page >= 1 && page <= total) pages.add(page);
  }
  const sorted = [...pages].sort((a, b) => a - b);
  return sorted.flatMap((page, index) => {
    const previous = sorted[index - 1];
    return previous !== undefined && page - previous > 1 ? ["gap" as const, page] : [page];
  });
};

/** ページ送り (件数の表示と、前へ・ページ番号・次へのリンク) */
export const Pagination = ({ page, hrefFor, linkComponent: Link = PlainLink }: PaginationProps) => {
  const from = page.total === 0 ? 0 : (page.page - 1) * page.perPage + 1;
  const to = Math.min(page.page * page.perPage, page.total);
  const Edge = ({ target, label, text }: { target: number; label: string; text: string }) =>
    target < 1 || target > page.totalPages ? (
      <span className={styles.pageLink} aria-disabled="true">
        {text}
      </span>
    ) : (
      <Link className={styles.pageLink} href={hrefFor(target)} aria-label={label}>
        {text}
      </Link>
    );
  return (
    <nav className={styles.pagination} aria-label="ページ送り">
      <p className={styles.summary}>
        {page.total} 件中 {from}–{to} 件
      </p>
      <ul className={styles.pageList}>
        <li>
          <Edge target={page.page - 1} label="前のページ" text="‹" />
        </li>
        {pageNumbers(page.page, page.totalPages).map((number, index) =>
          number === "gap" ? (
            // NOTE: 省略の位置はページ番号の並びから決まるため、index を key にする
            <li key={`gap-${index}`} className={styles.pageGap} aria-hidden="true">
              …
            </li>
          ) : (
            <li key={number}>
              <Link
                className={styles.pageLink}
                href={hrefFor(number)}
                aria-label={`${number} ページ目`}
                aria-current={number === page.page ? "page" : undefined}
              >
                {String(number)}
              </Link>
            </li>
          ),
        )}
        <li>
          <Edge target={page.page + 1} label="次のページ" text="›" />
        </li>
      </ul>
    </nav>
  );
};
