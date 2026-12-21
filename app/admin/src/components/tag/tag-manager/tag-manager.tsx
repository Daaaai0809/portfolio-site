import { Button, ConfirmDialog, Toaster, toast } from "@portfolio/ui/components";
import { useRef, useState } from "react";
import * as styles from "../../../styles/tags.css";
import { type ITagApiClient, TagApiClient } from "../../../repositories/tag/tagApiClient";
import type { TagResponse } from "../../../controller/tag/schema";
import { TagFormDialog } from "../tag-form-dialog/tag-form-dialog";

export type TagManagerProps = {
  /** タグ名の順に並べたタグ (ページの表示時に取得したもの) */
  initialTags: TagResponse[];
  /** 保存先。省略時は admin の API ルート (Storybook ではモックを渡す) */
  api?: ITagApiClient;
};

type Editing = { mode: "create" } | { mode: "edit"; tag: TagResponse };

/** 保存先の既定 (admin の API ルート) */
const defaultApi: ITagApiClient = new TagApiClient();

/** 一覧と同じ順 (タグ名の順) に並べる */
const byName = (a: TagResponse, b: TagResponse) =>
  a.name < b.name ? -1 : a.name > b.name ? 1 : a.id < b.id ? -1 : 1;

/**
 * タグの管理 (一覧・作成・編集・削除)
 *
 * - 一覧はタグ名の順。ブログの件数は下書きを含む
 * - 作成・編集はモーダルのフォーム。タグ名の重複などの誤りはフォームに表示する
 * - 削除は確認のモーダルで、いま紐づいているブログの件数を確かめてから行う。結果はトーストで知らせる
 * NOTE: ブラウザ上で状態を持つため、ページ (pages/tags.tsx) は island ではなく通常のページ (全体をハイドレーション) にする
 */
export const TagManager = ({ initialTags, api = defaultApi }: TagManagerProps) => {
  const [tags, setTags] = useState(initialTags);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [deleting, setDeleting] = useState<TagResponse | null>(null);
  /** 削除の確認で、いまのブログの件数を取得しているか */
  const [checkingCount, setCheckingCount] = useState(false);
  /**
   * いまのブログの件数を取得できなかった理由。取得できるまで削除させない
   * (一覧の件数は古い場合があり、使われていないと思って削除すると、ブログからタグが外れてしまうため)
   */
  const [countError, setCountError] = useState<string | null>(null);
  /** 削除の確認を開いているタグの ID (閉じた後・別のタグを開いた後に届いた応答を捨てるため) */
  const deletingId = useRef<string | null>(null);
  /** 削除の失敗。トーストはモーダルの後ろに隠れるため、確認のモーダル内に表示する */
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const replace = (tag: TagResponse) =>
    setTags((list) => list.map((item) => (item.id === tag.id ? tag : item)).sort(byName));

  const onSaved = (tag: TagResponse) => {
    if (editing?.mode === "edit") {
      replace(tag);
      toast.success(`「${tag.name}」を保存しました`);
    } else {
      setTags((list) => [...list, tag].sort(byName));
      toast.success(`「${tag.name}」を追加しました`);
    }
    setEditing(null);
  };

  /** 一覧を表示した後に変わっているかもしれないブログの件数を取り直す */
  const fetchCount = async (tag: TagResponse) => {
    setCountError(null);
    setCheckingCount(true);
    try {
      const result = await api.get(tag.id);
      if (deletingId.current !== tag.id) return;
      if (result.ok) {
        replace(result.data);
        setDeleting(result.data);
      } else {
        setCountError(result.error.message);
      }
    } finally {
      if (deletingId.current === tag.id) setCheckingCount(false);
    }
  };

  /** 削除の確認を開き、いまのブログの件数を取り直す */
  const openDelete = (tag: TagResponse) => {
    deletingId.current = tag.id;
    setDeleteError(null);
    setDeleting(tag);
    void fetchCount(tag);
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
    setTags((list) => list.filter((item) => item.id !== target.id));
    toast.success(`「${target.name}」を削除しました`);
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>タグ</h1>
        <Button onClick={() => setEditing({ mode: "create" })}>タグを追加</Button>
      </header>
      <p className={styles.lead}>ブログに付けるタグです。ブログ数は下書きを含めて数えています。</p>

      {tags.length === 0 ? (
        <p className={styles.empty}>タグはまだありません。「タグを追加」から登録してください。</p>
      ) : (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th className={styles.headCell} scope="col">
                  タグ名
                </th>
                <th className={`${styles.headCell} ${styles.numeric}`} scope="col">
                  ブログ数
                </th>
                <th className={`${styles.headCell} ${styles.numeric}`} scope="col">
                  操作
                </th>
              </tr>
            </thead>
            <tbody>
              {tags.map((tag) => (
                <tr key={tag.id}>
                  <th className={`${styles.cell} ${styles.name}`} scope="row">
                    {tag.name}
                  </th>
                  <td className={`${styles.cell} ${styles.numeric} ${styles.count}`}>
                    {tag.blogCount} 件
                  </td>
                  <td className={`${styles.cell} ${styles.actionsCell}`}>
                    <div className={styles.actions}>
                      <Button
                        size="sm"
                        variant="secondary"
                        aria-label={`${tag.name} を編集`}
                        onClick={() => setEditing({ mode: "edit", tag })}
                      >
                        編集
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        aria-label={`${tag.name} を削除`}
                        onClick={() => openDelete(tag)}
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

      <TagFormDialog
        open={editing !== null}
        tag={editing?.mode === "edit" ? editing.tag : undefined}
        onClose={() => setEditing(null)}
        onSubmit={(input) =>
          editing?.mode === "edit" ? api.update(editing.tag.id, input) : api.create(input)
        }
        onSaved={onSaved}
      />
      <ConfirmDialog
        id="tag-delete-dialog"
        open={deleting !== null}
        onClose={closeDelete}
        onConfirm={confirmDelete}
        title="タグを削除しますか?"
        description={deleting ? `「${deleting.name}」を削除します。元に戻せません。` : undefined}
        confirmLabel="削除する"
        tone="danger"
        // NOTE: いまのブログの件数を確かめてから削除させる
        confirmDisabled={checkingCount || countError !== null}
      >
        {deleting && countError !== null && !checkingCount ? (
          <div className={styles.dialogError} role="alert">
            <p>紐づいているブログの件数を確認できなかったため、削除できません: {countError}</p>
            <Button size="sm" variant="secondary" onClick={() => void fetchCount(deleting)}>
              もう一度確認する
            </Button>
          </div>
        ) : deleting ? (
          <p className={styles.dialogText} aria-live="polite">
            {checkingCount
              ? "紐づいているブログの件数を確認しています…"
              : deleting.blogCount > 0
                ? `このタグは ${deleting.blogCount} 件のブログ (下書きを含む) に付いています。削除するとそれらのブログからタグが外れます (ブログ自体は削除されません)。`
                : "このタグが付いているブログはありません。"}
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
