import type { Paginated } from "@portfolio/schema";
import { ConfirmDialog, Menu, MenuItem, Toaster, toast } from "@portfolio/ui/components";
import { useState } from "react";
import {
  type IProductApiClient,
  ProductApiClient,
} from "../../../repositories/product/productApiClient";
import * as styles from "../../../styles/contents.css";
import * as productStyles from "../../../styles/products.css";
import type {
  ProductSummaryResponse,
  ProductTechnologyResponse,
} from "../../../controller/product/schema";
import { type LinkComponent, PlainLink } from "../../link";
import { ProductFilters } from "../product-filters/product-filters";
import { splitDateTime, STATUS_LABEL } from "../../shared/format";
import {
  editHref,
  NEW_PRODUCT_PATH,
  type ProductListState,
  toListHref,
} from "../shared/list-query";
import { TechnologyIcon } from "../technology-picker/technology-chips";
import { Pagination } from "../../shared/pagination/pagination";

export type ProductListProps = {
  /** 検索結果 (ページの表示時に取得したもの) */
  page: Paginated<ProductSummaryResponse>;
  /** 検索条件 (URL クエリを既定値に丸めたもの) */
  state: ProductListState;
  /** 絞り込みに使える使用技術 (技術名の順) */
  technologies: readonly ProductTechnologyResponse[];
  /** 検索条件を変えたときなどに、一覧の URL へ移る (アプリでは Void のルーター) */
  navigate: (href: string) => void;
  /** 削除の後に一覧を取り直す (アプリでは Void のルーターの refresh) */
  refresh: () => void;
  /** 保存先。省略時は admin の API ルート (Storybook ではモックを渡す) */
  api?: IProductApiClient;
  linkComponent?: LinkComponent;
};

/** 日時 (日付と時刻の 2 行) */
const DateTime = ({ iso }: { iso: string }) => {
  const { date, time } = splitDateTime(iso);
  return (
    <time className={styles.dateTime} dateTime={iso}>
      <span>{date}</span>
      <span className={styles.muted}>{time}</span>
    </time>
  );
};

/** 保存先の既定 (admin の API ルート) */
const defaultApi: IProductApiClient = new ProductApiClient();

/**
 * Product の一覧 (検索・絞り込み・並び順・ページ送り・削除)
 *
 * - 検索条件は URL のクエリで持ち、変えるとその URL に移る (ページの loader が検索し直す)
 * - 各行のメニューから編集のページに移る・削除する。削除は確認のモーダルののち行い、結果はトーストで知らせる
 */
export const ProductList = ({
  page,
  state,
  technologies,
  navigate,
  refresh,
  api = defaultApi,
  linkComponent: Link = PlainLink,
}: ProductListProps) => {
  const [deleting, setDeleting] = useState<ProductSummaryResponse | null>(null);
  /** 削除の失敗。トーストはモーダルの後ろに隠れるため、確認のモーダル内に表示する */
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const confirmDelete = async () => {
    const target = deleting;
    if (!target) return;
    setDeleteError(null);
    const result = await api.delete(target.id);
    if (!result.ok) {
      setDeleteError(result.error.message);
      // NOTE: 例外を投げるとダイアログが開いたままになり、もう一度試せる
      throw new Error(result.error.message);
    }
    toast.success(`「${target.title}」を削除しました`);
    refresh();
  };

  const filtered =
    state.keyword !== undefined || state.technologyIds.length > 0 || state.status !== undefined;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Product</h1>
        <Link className={styles.newLink} href={NEW_PRODUCT_PATH}>
          Product を追加
        </Link>
      </header>

      <ProductFilters
        // NOTE: URL が変わったら (戻る・進むを含む) 入力中のタイトルを検索条件に戻すため、key で作り直す
        key={state.keyword ?? ""}
        state={state}
        technologies={technologies}
        onChange={(next) => navigate(toListHref(next))}
      />

      {page.items.length === 0 ? (
        <p className={styles.empty}>
          {page.total > 0
            ? "このページに Product はありません。"
            : filtered
              ? "条件に合う Product はありません。"
              : "Product はまだありません。「Product を追加」から作成してください。"}
        </p>
      ) : (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th className={styles.headCell} scope="col">
                  サムネイル
                </th>
                <th className={styles.headCell} scope="col">
                  タイトル
                </th>
                <th className={styles.headCell} scope="col">
                  状態
                </th>
                <th className={styles.headCell} scope="col">
                  使用技術
                </th>
                <th className={styles.headCell} scope="col">
                  投稿日
                </th>
                <th className={styles.headCell} scope="col">
                  編集日
                </th>
                <th className={`${styles.headCell} ${styles.numeric}`} scope="col">
                  閲覧数
                </th>
                <th className={`${styles.headCell} ${styles.numeric}`} scope="col">
                  操作
                </th>
              </tr>
            </thead>
            <tbody>
              {page.items.map((product) => (
                <tr key={product.id}>
                  <td className={styles.cell}>
                    {product.thumbnailUrl ? (
                      <img
                        className={productStyles.thumbnail}
                        src={product.thumbnailUrl}
                        alt=""
                        loading="lazy"
                      />
                    ) : (
                      <span className={productStyles.thumbnailEmpty}>なし</span>
                    )}
                  </td>
                  <th className={`${styles.cell} ${styles.titleCell}`} scope="row">
                    <Link className={styles.titleLink} href={editHref(product.id)}>
                      {product.title}
                    </Link>
                  </th>
                  <td className={styles.cell}>
                    <span className={styles.status[product.status]}>
                      {STATUS_LABEL[product.status]}
                    </span>
                  </td>
                  <td className={styles.cell}>
                    {product.technologies.length > 0 ? (
                      <ul className={styles.tags} aria-label="使用技術">
                        {product.technologies.map((technology) => (
                          <li
                            key={technology.id}
                            className={`${styles.tag} ${productStyles.technologyChip}`}
                          >
                            <TechnologyIcon src={technology.iconUrl} />
                            {technology.name}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <span className={styles.muted}>—</span>
                    )}
                  </td>
                  <td className={`${styles.cell} ${styles.nowrap}`}>
                    {product.publishedAt ? (
                      <DateTime iso={product.publishedAt} />
                    ) : (
                      <span className={styles.muted}>未公開</span>
                    )}
                  </td>
                  <td className={`${styles.cell} ${styles.nowrap}`}>
                    <DateTime iso={product.updatedAt} />
                  </td>
                  <td className={`${styles.cell} ${styles.nowrap} ${styles.numeric}`}>
                    {product.views.toLocaleString("ja-JP")}
                  </td>
                  <td className={`${styles.cell} ${styles.numeric}`}>
                    <Menu
                      id={`product-menu-${product.id}`}
                      label={`${product.title} の操作`}
                      iconOnly
                      align="end"
                    >
                      <MenuItem href={editHref(product.id)}>編集</MenuItem>
                      <MenuItem
                        tone="danger"
                        onSelect={() => {
                          setDeleteError(null);
                          setDeleting(product);
                        }}
                      >
                        削除
                      </MenuItem>
                    </Menu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {page.total > 0 ? (
        <Pagination
          page={page}
          hrefFor={(number) => toListHref({ ...state, page: number })}
          linkComponent={Link}
        />
      ) : null}

      <ConfirmDialog
        id="product-delete-dialog"
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title="Product を削除しますか?"
        description={
          deleting
            ? `「${deleting.title}」を削除します。閲覧数も含めて元に戻せません (サムネイルの画像も削除します)。`
            : undefined
        }
        confirmLabel="削除する"
        tone="danger"
      >
        {deleteError ? (
          <p className={styles.alert} role="alert">
            削除できませんでした: {deleteError}
          </p>
        ) : null}
      </ConfirmDialog>
      <Toaster />
    </div>
  );
};
