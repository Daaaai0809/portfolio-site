import { Button, ConfirmDialog, Toaster, toast } from "@portfolio/ui/components";
import { useRef, useState } from "react";
import * as styles from "../../../styles/technologies.css";
import {
  type ITechnologyApiClient,
  TechnologyApiClient,
} from "../../../repositories/technology/technologyApiClient";
import type { TechnologyResponse } from "../../../controller/technology/schema";
import { TechnologyFormDialog } from "../technology-form-dialog/technology-form-dialog";

export type TechnologyManagerProps = {
  /** 技術名の順に並べた使用技術 (ページの表示時に取得したもの) */
  initialTechnologies: TechnologyResponse[];
  /** 保存先。省略時は admin の API ルート (Storybook ではモックを渡す) */
  api?: ITechnologyApiClient;
};

type Editing = { mode: "create" } | { mode: "edit"; technology: TechnologyResponse };

/** 保存先の既定 (admin の API ルート) */
const defaultApi: ITechnologyApiClient = new TechnologyApiClient();

/** 一覧と同じ順 (技術名の順) に並べる */
const byName = (a: TechnologyResponse, b: TechnologyResponse) =>
  a.name < b.name ? -1 : a.name > b.name ? 1 : a.id < b.id ? -1 : 1;

/**
 * 使用技術の管理 (一覧・作成・編集・削除)
 *
 * - 一覧は技術名の順。Product の件数は下書きを含む
 * - 作成・編集はモーダルのフォーム (技術名・アイコン画像)。技術名の重複などの誤りはフォームに表示する
 * - 削除は確認のモーダルで、いま紐づいている Product の件数を確かめてから行う。結果はトーストで知らせる
 * NOTE: ブラウザ上で状態を持つため、ページ (pages/technologies.tsx) は island ではなく通常のページ (全体をハイドレーション) にする
 */
export const TechnologyManager = ({
  initialTechnologies,
  api = defaultApi,
}: TechnologyManagerProps) => {
  const [technologies, setTechnologies] = useState(initialTechnologies);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [deleting, setDeleting] = useState<TechnologyResponse | null>(null);
  /** 削除の確認で、いまの Product の件数を取得しているか */
  const [checkingCount, setCheckingCount] = useState(false);
  /**
   * いまの Product の件数を取得できなかった理由。取得できるまで削除させない
   * (一覧の件数は古い場合があり、使われていないと思って削除すると、Product から使用技術が外れてしまうため)
   */
  const [countError, setCountError] = useState<string | null>(null);
  /** 削除の確認を開いている使用技術の ID (閉じた後・別の使用技術を開いた後に届いた応答を捨てるため) */
  const deletingId = useRef<string | null>(null);
  /** 削除の失敗。トーストはモーダルの後ろに隠れるため、確認のモーダル内に表示する */
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const replace = (technology: TechnologyResponse) =>
    setTechnologies((list) =>
      list.map((item) => (item.id === technology.id ? technology : item)).sort(byName),
    );

  const onSaved = (technology: TechnologyResponse) => {
    if (editing?.mode === "edit") {
      replace(technology);
      toast.success(`「${technology.name}」を保存しました`);
    } else {
      setTechnologies((list) => [...list, technology].sort(byName));
      toast.success(`「${technology.name}」を追加しました`);
    }
    setEditing(null);
  };

  /** 一覧を表示した後に変わっているかもしれない Product の件数を取り直す */
  const fetchCount = async (technology: TechnologyResponse) => {
    setCountError(null);
    setCheckingCount(true);
    try {
      const result = await api.get(technology.id);
      if (deletingId.current !== technology.id) return;
      if (result.ok) {
        replace(result.data);
        setDeleting(result.data);
      } else {
        setCountError(result.error.message);
      }
    } finally {
      if (deletingId.current === technology.id) setCheckingCount(false);
    }
  };

  /** 削除の確認を開き、いまの Product の件数を取り直す */
  const openDelete = (technology: TechnologyResponse) => {
    deletingId.current = technology.id;
    setDeleteError(null);
    setDeleting(technology);
    void fetchCount(technology);
  };

  const closeDelete = () => {
    deletingId.current = null;
    setDeleting(null);
  };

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
    setTechnologies((list) => list.filter((item) => item.id !== target.id));
    toast.success(`「${target.name}」を削除しました`);
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>使用技術</h1>
        <Button onClick={() => setEditing({ mode: "create" })}>使用技術を追加</Button>
      </header>
      <p className={styles.lead}>
        Product で使った技術です。Product 数は下書きを含めて数えています。
      </p>

      {technologies.length === 0 ? (
        <p className={styles.empty}>
          使用技術はまだありません。「使用技術を追加」から登録してください。
        </p>
      ) : (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th className={`${styles.headCell} ${styles.iconCell}`} scope="col">
                  アイコン
                </th>
                <th className={styles.headCell} scope="col">
                  技術名
                </th>
                <th className={`${styles.headCell} ${styles.numeric}`} scope="col">
                  Product 数
                </th>
                <th className={`${styles.headCell} ${styles.numeric}`} scope="col">
                  操作
                </th>
              </tr>
            </thead>
            <tbody>
              {technologies.map((technology) => (
                <tr key={technology.id}>
                  <td className={`${styles.cell} ${styles.iconCell}`}>
                    {/* NOTE: 技術名を隣の列に表示するため、アイコンは装飾として扱う */}
                    <img className={styles.icon} src={technology.iconUrl} alt="" />
                  </td>
                  <th className={`${styles.cell} ${styles.name}`} scope="row">
                    {technology.name}
                  </th>
                  <td className={`${styles.cell} ${styles.numeric} ${styles.count}`}>
                    {technology.productCount} 件
                  </td>
                  <td className={`${styles.cell} ${styles.actionsCell}`}>
                    <div className={styles.actions}>
                      <Button
                        size="sm"
                        variant="secondary"
                        aria-label={`${technology.name} を編集`}
                        onClick={() => setEditing({ mode: "edit", technology })}
                      >
                        編集
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        aria-label={`${technology.name} を削除`}
                        onClick={() => openDelete(technology)}
                      >
                        削除
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <TechnologyFormDialog
        open={editing !== null}
        technology={editing?.mode === "edit" ? editing.technology : undefined}
        onClose={() => setEditing(null)}
        onSubmit={(form) =>
          editing?.mode === "edit" ? api.update(editing.technology.id, form) : api.create(form)
        }
        onSaved={onSaved}
      />
      <ConfirmDialog
        id="technology-delete-dialog"
        open={deleting !== null}
        onClose={closeDelete}
        onConfirm={confirmDelete}
        title="使用技術を削除しますか?"
        description={deleting ? `「${deleting.name}」を削除します。元に戻せません。` : undefined}
        confirmLabel="削除する"
        tone="danger"
        // NOTE: いまの Product の件数を確かめてから削除させる
        confirmDisabled={checkingCount || countError !== null}
      >
        {deleting && countError !== null && !checkingCount ? (
          <div className={styles.dialogError} role="alert">
            <p>紐づいている Product の件数を確認できなかったため、削除できません: {countError}</p>
            <Button size="sm" variant="secondary" onClick={() => void fetchCount(deleting)}>
              もう一度確認する
            </Button>
          </div>
        ) : deleting ? (
          <p className={styles.dialogText} aria-live="polite">
            {checkingCount
              ? "紐づいている Product の件数を確認しています…"
              : deleting.productCount > 0
                ? `この技術は ${deleting.productCount} 件の Product (下書きを含む) で使われています。削除するとそれらの Product から外れます (Product 自体は削除されません)。`
                : "この技術を使っている Product はありません。"}
          </p>
        ) : null}
        {deleteError ? (
          <p className={styles.dialogError} role="alert">
            削除できませんでした: {deleteError}
          </p>
        ) : null}
      </ConfirmDialog>
      <Toaster />
    </div>
  );
};
