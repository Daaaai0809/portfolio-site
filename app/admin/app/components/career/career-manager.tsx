import { Button, ConfirmDialog, Toaster, toast } from "@portfolio/ui/components";
import { useEffect, useState } from "hono/jsx";
import * as styles from "../../styles/careers.css";
import { CareerApiClient, type ICareerApiClient } from "../../repositories/career/careerApiClient";
import type { CareerOutput } from "../../usecase/career/careerInteractor";
import { CareerFormDialog } from "./career-form-dialog";
import { formatPeriod } from "./format";

export type CareerManagerProps = {
  /** 表示順に並べた経歴 (ページの表示時に取得したもの) */
  initialCareers: CareerOutput[];
  /** 保存先。省略時は admin の API ルート (Storybook ではモックを渡す) */
  api?: ICareerApiClient;
};

type Editing = { mode: "create" } | { mode: "edit"; career: CareerOutput };

/** 保存先の既定 (admin の API ルート) */
const defaultApi: ICareerApiClient = new CareerApiClient();

const sameOrder = (a: CareerOutput[], b: CareerOutput[]) =>
  a.length === b.length && a.every((career, i) => career.id === b[i]?.id);

/** 配列の from 番目の要素を to 番目に移す */
const moveItem = <T,>(items: T[], from: number, to: number): T[] => {
  const next = [...items];
  const [item] = next.splice(from, 1);
  if (item !== undefined) next.splice(to, 0, item);
  return next;
};

/**
 * 経歴の管理 (一覧・並べ替え・作成・編集・削除)
 *
 * - 並べ替えはドラッグか ↑↓ ボタンで行い、「並び順を保存」でまとめて保存する (保存するまでは取り消せる)
 * - 作成・編集はモーダルのフォーム、削除は確認のモーダルののち行う。結果はトーストで知らせる
 * NOTE: ブラウザ上で動くため、アプリでは island (app/islands/) から使う
 */
export const CareerManager = ({ initialCareers, api = defaultApi }: CareerManagerProps) => {
  /** 保存済みの並び順 */
  const [saved, setSaved] = useState(initialCareers);
  /** 表示している並び順 (並べ替え中は saved と異なる) */
  const [careers, setCareers] = useState(initialCareers);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [deleting, setDeleting] = useState<CareerOutput | null>(null);
  /** 削除の失敗。トーストはモーダルの後ろに隠れるため、確認のモーダル内に表示する */
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  /** スクリーンリーダー向けの読み上げ (並べ替えの結果) */
  const [announcement, setAnnouncement] = useState("");

  /** ブラウザで表示された後か。Toaster は SSR できない (useSyncExternalStore) ため、表示後にだけ描画する */
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const dirty = !sameOrder(careers, saved);

  /** 保存済みの一覧と表示中の一覧の両方に変更を反映する (並べ替え中の順序は保つ) */
  const applyToBoth = (fn: (list: CareerOutput[]) => CareerOutput[]) => {
    setSaved(fn);
    setCareers(fn);
  };

  const move = (index: number, offset: -1 | 1) => {
    const to = index + offset;
    const career = careers[index];
    if (!career || to < 0 || to >= careers.length) return;
    setCareers(moveItem(careers, index, to));
    setAnnouncement(`${career.organization} を ${to + 1} 番目に移動しました`);
  };

  const saveOrder = async () => {
    setSavingOrder(true);
    try {
      const result = await api.reorder(careers.map((career) => career.id));
      if (result.ok) {
        setSaved(result.data);
        setCareers(result.data);
        toast.success("並び順を保存しました");
      } else {
        toast.danger(result.error.message, { title: "並び順を保存できませんでした" });
      }
    } finally {
      setSavingOrder(false);
    }
  };

  const resetOrder = () => {
    setCareers(saved);
    setAnnouncement("並び順の変更を取り消しました");
  };

  const onSaved = (career: CareerOutput) => {
    if (editing?.mode === "edit") {
      applyToBoth((list) => list.map((item) => (item.id === career.id ? career : item)));
      toast.success("経歴を保存しました");
    } else {
      applyToBoth((list) => [...list, career]);
      toast.success("経歴を追加しました");
    }
    setEditing(null);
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
    applyToBoth((list) => list.filter((item) => item.id !== target.id));
    toast.success(`「${target.organization}」を削除しました`);
  };

  // ---- ドラッグでの並べ替え ----
  const onDragStart = (event: DragEvent, id: string) => {
    setDraggingId(id);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = "move";
      // NOTE: Firefox はデータを設定しないとドラッグが始まらない
      event.dataTransfer.setData("text/plain", id);
    }
  };

  const onDragOver = (event: DragEvent, overId: string) => {
    if (draggingId === null) return;
    event.preventDefault();
    if (draggingId === overId) return;
    const from = careers.findIndex((career) => career.id === draggingId);
    const to = careers.findIndex((career) => career.id === overId);
    if (from >= 0 && to >= 0) setCareers(moveItem(careers, from, to));
  };

  const onDragEnd = () => {
    const index = careers.findIndex((career) => career.id === draggingId);
    const career = careers[index];
    if (career) setAnnouncement(`${career.organization} を ${index + 1} 番目に移動しました`);
    setDraggingId(null);
  };

  return (
    <div class={styles.page}>
      <header class={styles.header}>
        <h1 class={styles.title}>経歴</h1>
        {/* NOTE: 並び順の保存中に追加・編集・削除すると、保存の応答で一覧が古い内容に戻るため、保存中は操作させない */}
        <Button onClick={() => setEditing({ mode: "create" })} disabled={savingOrder}>
          経歴を追加
        </Button>
      </header>
      <p class={styles.lead}>
        Home 画面には上から順に表示します。並び順はドラッグか ↑↓
        のボタンで変え、「並び順を保存」で保存してください。
      </p>

      {careers.length === 0 ? (
        <p class={styles.empty}>経歴はまだありません。「経歴を追加」から登録してください。</p>
      ) : (
        <ol class={styles.list} aria-label="経歴 (表示順)">
          {careers.map((career, index) => (
            <li
              key={career.id}
              class={styles.item}
              // NOTE: hono/jsx は true を draggable="" にするが、ブラウザはそれをドラッグ可能とみなさないため文字列で渡す
              draggable={savingOrder ? "false" : "true"}
              data-dragging={draggingId === career.id ? "true" : undefined}
              onDragStart={(event: DragEvent) => onDragStart(event, career.id)}
              onDragOver={(event: DragEvent) => onDragOver(event, career.id)}
              onDrop={(event: DragEvent) => event.preventDefault()}
              onDragEnd={onDragEnd}
            >
              <span class={styles.handle} aria-hidden="true" title="ドラッグして並べ替え">
                ⋮⋮
              </span>
              <img
                class={styles.icon}
                src={career.iconUrl}
                alt=""
                width={48}
                height={48}
                draggable="false"
              />
              <div class={styles.body}>
                <p class={styles.organization}>{career.organization}</p>
                {career.department ? <p class={styles.department}>{career.department}</p> : null}
                <p class={styles.period}>{formatPeriod(career)}</p>
                {career.summary ? <p class={styles.summary}>{career.summary}</p> : null}
              </div>
              <div class={styles.actions}>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={`${career.organization} を上へ移動`}
                  disabled={index === 0 || savingOrder}
                  onClick={() => move(index, -1)}
                >
                  ↑
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={`${career.organization} を下へ移動`}
                  disabled={index === careers.length - 1 || savingOrder}
                  onClick={() => move(index, 1)}
                >
                  ↓
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  aria-label={`${career.organization} を編集`}
                  disabled={savingOrder}
                  onClick={() => setEditing({ mode: "edit", career })}
                >
                  編集
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  aria-label={`${career.organization} を削除`}
                  disabled={savingOrder}
                  onClick={() => {
                    setDeleteError(null);
                    setDeleting(career);
                  }}
                >
                  削除
                </Button>
              </div>
            </li>
          ))}
        </ol>
      )}

      {dirty ? (
        <div class={styles.orderBar} role="region" aria-label="並び順の変更">
          <span>並び順が変更されています (まだ保存していません)</span>
          <div class={styles.orderBarActions}>
            <Button variant="secondary" onClick={resetOrder} disabled={savingOrder}>
              取り消す
            </Button>
            <Button onClick={saveOrder} loading={savingOrder}>
              並び順を保存
            </Button>
          </div>
        </div>
      ) : null}

      <p class={styles.visuallyHidden} aria-live="polite">
        {announcement}
      </p>

      <CareerFormDialog
        open={editing !== null}
        career={editing?.mode === "edit" ? editing.career : undefined}
        onClose={() => setEditing(null)}
        onSubmit={(form) =>
          editing?.mode === "edit" ? api.update(editing.career.id, form) : api.create(form)
        }
        onSaved={onSaved}
      />
      <ConfirmDialog
        id="career-delete-dialog"
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title="経歴を削除しますか?"
        description={
          deleting
            ? `「${deleting.organization}」を削除します。アイコンの画像も削除され、元に戻せません。`
            : undefined
        }
        confirmLabel="削除する"
        tone="danger"
      >
        {deleteError ? (
          <p class={styles.dialogError} role="alert">
            削除できませんでした: {deleteError}
          </p>
        ) : null}
      </ConfirmDialog>
      {mounted ? <Toaster /> : null}
    </div>
  );
};
