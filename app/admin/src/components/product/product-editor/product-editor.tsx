import {
  type FieldErrors,
  type PublishStatus,
  TOO_MANY_PRODUCT_THUMBNAILS,
} from "@portfolio/schema";
import {
  Button,
  ConfirmDialog,
  Textarea,
  TextField,
  Toaster,
  Toggle,
  toast,
} from "@portfolio/ui/components";
import { type FormEvent, useEffect, useRef, useState } from "react";
import type {
  ProductFormField,
  ProductResponse,
  ProductTechnologyResponse,
} from "../../../controller/product/schema";
import {
  type IProductApiClient,
  ProductApiClient,
} from "../../../repositories/product/productApiClient";
import * as styles from "../../../styles/contents.css";
import * as productStyles from "../../../styles/products.css";
import { type LinkComponent, PlainLink } from "../../link";
import { ChipPicker } from "../../shared/chip-picker/chip-picker";
import { formatDateTime, STATUS_LABEL } from "../../shared/format";
import { MarkdownPreview } from "../../shared/markdown-preview/markdown-preview";
import { MarkdownToolbar } from "../../shared/markdown-toolbar/markdown-toolbar";
import { useLeaveGuard } from "../../shared/use-leave-guard";
import { PRODUCTS_PATH } from "../shared/list-query";
import { NewTechnologyField } from "../technology-picker/new-technology-field";
import { toChipItems } from "../technology-picker/technology-chips";
import {
  addFiles,
  type EditorThumbnail,
  releasePreviews,
  sameThumbnails,
  toEditorThumbnails,
} from "../thumbnails-field/thumbnails";
import { ThumbnailsField } from "../thumbnails-field/thumbnails-field";

export type ProductEditorProps = {
  /** 編集する Product。未指定なら新規作成 */
  product?: ProductResponse;
  /** 紐付けられる使用技術 (技術名の順) */
  technologies: readonly ProductTechnologyResponse[];
  /** 新規作成で保存したとき (アプリでは作成した Product の編集ページに移る) */
  onCreated: (product: ProductResponse) => void;
  /** 保存先。省略時は admin の API ルート (Storybook ではモックを渡す) */
  api?: IProductApiClient;
  linkComponent?: LinkComponent;
};

/** 保存先の既定 (admin の API ルート) */
const defaultApi: IProductApiClient = new ProductApiClient();

/** 使用技術の一覧と同じ順 (技術名の順) に並べる */
const byName = (a: ProductTechnologyResponse, b: ProductTechnologyResponse) =>
  a.name < b.name ? -1 : a.name > b.name ? 1 : 0;

type Tab = "edit" | "preview";

/** エディタの入力 (サムネイルのファイルは入力欄が持つ) */
type FormState = {
  title: string;
  summary: string;
  status: PublishStatus;
  technologyIds: string[];
  /** 保存時に登録する使用技術の名前 */
  newTechnologyNames: string[];
};

const toForm = (product?: ProductResponse): FormState => ({
  title: product?.title ?? "",
  summary: product?.summary ?? "",
  status: product?.status ?? "draft",
  technologyIds: product?.technologies.map((technology) => technology.id) ?? [],
  newTechnologyNames: [],
});

const sameList = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((value, index) => value === b[index]);

const sameForm = (a: FormState, b: FormState) =>
  a.title === b.title &&
  a.summary === b.summary &&
  a.status === b.status &&
  sameList(a.technologyIds, b.technologyIds) &&
  sameList(a.newTechnologyNames, b.newTechnologyNames);

/** 入力を API のリクエスト (multipart/form-data。項目は ProductFormField) にする */
const toFormData = (form: FormState, thumbnails: readonly EditorThumbnail[]): FormData => {
  const data = new FormData();
  const set = (name: ProductFormField, value: string | File) => data.append(name, value);
  set("title", form.title);
  set("summary", form.summary);
  set("status", form.status);
  for (const id of form.technologyIds) set("technologyIds", id);
  for (const name of form.newTechnologyNames) set("newTechnologyNames", name);
  // NOTE: 並べた順が表示順になる。登録済みのものは ID、新しく選んだものは画像を送る
  for (const { id, file } of thumbnails) set("thumbnails", file ?? id);
  return data;
};

const SUMMARY_ID = "product-summary";
const TECHNOLOGIES_ERROR_ID = "product-technologies-error";

/**
 * Product のエディタ (作成・編集)
 *
 * - タイトル・サムネイル (任意・複数。登録済みのものの削除だけは、保存を待たずに反映する)・概要 (Markdown)・使用技術 (複数選択)・公開状態 (トグル)
 * - 概要は「編集 / プレビュー」のタブで切り替える。プレビューは公開サイトと同じ変換結果
 * - 一覧にない使用技術は名前を加えておき、保存時に登録して紐付ける
 * - 入力の誤りはフィールドごとに表示し、保存の結果はトーストで知らせる
 * - 保存していない変更があるときは、ページを離れる前にブラウザが確認する
 */
export const ProductEditor = ({
  product,
  technologies: initialTechnologies,
  onCreated,
  api = defaultApi,
  linkComponent: Link = PlainLink,
}: ProductEditorProps) => {
  /** 保存済みの内容 */
  const [saved, setSaved] = useState<ProductResponse | undefined>(product);
  const [form, setForm] = useState<FormState>(() => toForm(product));
  /** サムネイル (表示順。登録済みのものと、新しく選んだ保存前のもの) */
  const [thumbnails, setThumbnails] = useState<EditorThumbnail[]>(() =>
    toEditorThumbnails(product?.thumbnails),
  );
  /** 削除を確認している登録済みのサムネイル */
  const [deletingThumbnail, setDeletingThumbnail] = useState<EditorThumbnail | null>(null);
  /** サムネイルの削除の失敗。トーストはモーダルの後ろに隠れるため、確認のモーダル内に表示する */
  const [thumbnailDeleteError, setThumbnailDeleteError] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [pending, setPending] = useState(false);
  /**
   * 概要のメディア (画像・動画) をアップロードしている途中か
   * (挿入する前に保存すると、新規作成では挿入する前にページを移り、編集では保存の結果で挿入した概要を上書きするため保存させない)
   */
  const [mediaPending, setMediaPending] = useState(false);
  const [tab, setTab] = useState<Tab>("edit");
  /** 紐付けられる使用技術 (保存時に登録したものを加える) */
  const [technologies, setTechnologies] =
    useState<readonly ProductTechnologyResponse[]>(initialTechnologies);
  const summaryRef = useRef<HTMLTextAreaElement>(null);

  const dirty = !sameForm(form, toForm(saved)) || !sameThumbnails(thumbnails, saved?.thumbnails);

  useLeaveGuard(dirty);

  // NOTE: ページを離れるときに、保存しなかった画像のプレビューを解放する
  const thumbnailsRef = useRef(thumbnails);
  useEffect(() => {
    thumbnailsRef.current = thumbnails;
  }, [thumbnails]);
  useEffect(() => () => releasePreviews(thumbnailsRef.current), []);

  const update = (next: Partial<FormState>) => setForm((current) => ({ ...current, ...next }));

  /** 新しい使用技術の名前を加える。既存と同じ名前ならその使用技術を選ぶ */
  const addTechnologyName = (name: string): boolean => {
    const existing = technologies.find((technology) => technology.name === name);
    if (existing) {
      setForm((current) =>
        current.technologyIds.includes(existing.id)
          ? current
          : { ...current, technologyIds: [...current.technologyIds, existing.id] },
      );
      toast.info(`「${existing.name}」は登録済みのため、選んだ状態にしました`);
      return false;
    }
    setForm((current) =>
      current.newTechnologyNames.includes(name)
        ? current
        : { ...current, newTechnologyNames: [...current.newTechnologyNames, name] },
    );
    return true;
  };

  const addThumbnails = (files: File[]) => {
    const added = addFiles(thumbnails, files);
    setThumbnails(added.thumbnails);
    if (added.rejected > 0) {
      toast.caution(`${TOO_MANY_PRODUCT_THUMBNAILS} (${added.rejected} 枚は追加していません)`);
    }
  };

  /** 保存前の画像は選択を取り消すだけにし、登録済みのものは確認してから削除する */
  const removeThumbnail = (thumbnail: EditorThumbnail) => {
    if (thumbnail.file) {
      releasePreviews([thumbnail]);
      setThumbnails((list) => list.filter(({ id }) => id !== thumbnail.id));
      return;
    }
    setThumbnailDeleteError(null);
    setDeletingThumbnail(thumbnail);
  };

  const confirmDeleteThumbnail = async () => {
    const target = deletingThumbnail;
    if (!target || !saved) return;
    setThumbnailDeleteError(null);
    const result = await api.deleteThumbnail(saved.id, target.id);
    // NOTE: すでに別の画面で削除されていた (NOT_FOUND) ときも、この画面から取り除く
    if (!result.ok && result.error.code !== "NOT_FOUND") {
      setThumbnailDeleteError(result.error.message);
      // NOTE: 例外を投げるとダイアログが開いたままになり、もう一度試せる
      throw new Error(result.error.message);
    }
    // NOTE: 編集中のほかの項目は変えず、サムネイルだけを取り除く
    const without = <T extends { id: string }>(list: readonly T[]) =>
      list.filter(({ id }) => id !== target.id);
    setSaved((current) => current && { ...current, thumbnails: without(current.thumbnails) });
    setThumbnails(without);
    toast.success("サムネイルを削除しました");
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // NOTE: タイトル欄の Enter でも送信されるため、ボタンを押せなくするだけでなくここでも止める
    if (mediaPending) return;
    setPending(true);
    try {
      const data = toFormData(form, thumbnails);
      const result = saved ? await api.update(saved.id, data) : await api.create(data);
      if (!result.ok) {
        const fieldErrors = result.error.fieldErrors ?? {};
        setErrors(fieldErrors);
        // NOTE: 概要の誤りはプレビュー中だと見えないため、編集のタブに戻す
        if (fieldErrors.summary) setTab("edit");
        toast.danger(result.error.message, { title: "保存できませんでした" });
        return;
      }
      setErrors({});
      setSaved(result.data);
      setForm(toForm(result.data));
      releasePreviews(thumbnails);
      setThumbnails(toEditorThumbnails(result.data.thumbnails));
      // NOTE: 保存時に登録した使用技術を、選べる使用技術に加える
      setTechnologies((list) => {
        const known = new Set(list.map((technology) => technology.id));
        const added = result.data.technologies.filter((technology) => !known.has(technology.id));
        return added.length > 0 ? [...list, ...added].sort(byName) : list;
      });
      if (saved) {
        toast.success(`「${result.data.title}」を保存しました`);
      } else {
        toast.success(`「${result.data.title}」を作成しました`);
        onCreated(result.data);
      }
    } finally {
      setPending(false);
    }
  };

  const summaryErrors = errors.summary ?? [];
  const technologyErrors = [...(errors.technologyIds ?? []), ...(errors.newTechnologyNames ?? [])];

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>{saved ? "Product を編集" : "Product を追加"}</h1>
        <Link className={styles.titleLink} href={PRODUCTS_PATH}>
          ← 一覧に戻る
        </Link>
      </header>
      {saved ? (
        <dl className={styles.editorMeta}>
          <div>
            <dt className={styles.editorMetaLabel}>状態</dt>
            <dd className={styles.editorMetaValue}>{STATUS_LABEL[saved.status]}</dd>
          </div>
          <div>
            <dt className={styles.editorMetaLabel}>投稿日</dt>
            <dd className={styles.editorMetaValue}>
              {saved.publishedAt ? formatDateTime(saved.publishedAt) : "未公開"}
            </dd>
          </div>
          <div>
            <dt className={styles.editorMetaLabel}>編集日</dt>
            <dd className={styles.editorMetaValue}>{formatDateTime(saved.updatedAt)}</dd>
          </div>
          <div>
            <dt className={styles.editorMetaLabel}>閲覧数</dt>
            <dd className={styles.editorMetaValue}>{saved.views.toLocaleString("ja-JP")}</dd>
          </div>
        </dl>
      ) : null}

      <form className={styles.editor} onSubmit={submit} noValidate>
        <TextField
          name="title"
          label="タイトル"
          required
          value={form.title}
          onChange={(event) => update({ title: event.currentTarget.value })}
          errors={errors}
          disabled={pending}
        />

        <ThumbnailsField
          thumbnails={thumbnails}
          onAdd={addThumbnails}
          onReorder={setThumbnails}
          onRemove={removeThumbnail}
          errors={errors.thumbnails}
          disabled={pending}
        />

        <div className={styles.bodyField}>
          <div className={styles.bodyHeader}>
            <label className={styles.fieldLabel} htmlFor={SUMMARY_ID}>
              概要 (Markdown)
            </label>
            <div className={styles.tabs} role="tablist" aria-label="概要の表示">
              {(
                [
                  ["edit", "編集"],
                  ["preview", "プレビュー"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  id={`product-tab-${value}`}
                  aria-selected={tab === value}
                  aria-controls={`product-panel-${value}`}
                  className={styles.tab}
                  onClick={() => setTab(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div
            id="product-panel-edit"
            role="tabpanel"
            aria-labelledby="product-tab-edit"
            hidden={tab !== "edit"}
            className={styles.bodyPanel}
          >
            <MarkdownToolbar
              textareaRef={summaryRef}
              onChange={(summary) => update({ summary })}
              controls={SUMMARY_ID}
              disabled={pending}
              uploadMedia={async (file) => {
                setMediaPending(true);
                try {
                  return await api.uploadMedia(file);
                } finally {
                  // NOTE: ツールバーは結果を受け取った直後 (同じ処理の続き) に挿入するため、保存できるのは挿入した後になる
                  setMediaPending(false);
                }
              }}
            />
            <Textarea
              ref={summaryRef}
              id={SUMMARY_ID}
              name="summary"
              className={styles.bodyInput}
              value={form.summary}
              onChange={(event) => update({ summary: event.currentTarget.value })}
              aria-required="true"
              aria-invalid={summaryErrors.length > 0 ? "true" : undefined}
              aria-describedby={summaryErrors.length > 0 ? `${SUMMARY_ID}-error` : undefined}
              disabled={pending}
            />
          </div>
          {tab === "preview" ? (
            <div id="product-panel-preview" role="tabpanel" aria-labelledby="product-tab-preview">
              <MarkdownPreview
                title={form.title}
                body={form.summary}
                label="概要のプレビュー"
                emptyMessage="概要を入力するとここに表示します。"
                api={api}
              />
            </div>
          ) : null}
          {summaryErrors.length > 0 ? (
            <p id={`${SUMMARY_ID}-error`} className={styles.fieldError}>
              {summaryErrors.join(" ")}
            </p>
          ) : null}
        </div>

        <div className={styles.bodyField}>
          <span className={styles.fieldLabel} id="product-technologies-label">
            使用技術
          </span>
          <ChipPicker
            items={toChipItems(technologies)}
            emptyMessage="使用技術はまだありません。下の欄から追加できます。"
            selected={form.technologyIds}
            label="紐付ける使用技術"
            describedBy={technologyErrors.length > 0 ? TECHNOLOGIES_ERROR_ID : undefined}
            onChange={(technologyIds) => update({ technologyIds })}
            disabled={pending}
          />
          {technologyErrors.length > 0 ? (
            <p id={TECHNOLOGIES_ERROR_ID} className={styles.fieldError}>
              {technologyErrors.join(" ")}
            </p>
          ) : null}
          <NewTechnologyField
            names={form.newTechnologyNames}
            onAdd={addTechnologyName}
            onRemove={(name) =>
              update({
                newTechnologyNames: form.newTechnologyNames.filter((value) => value !== name),
              })
            }
            disabled={pending}
          />
        </div>

        <div className={styles.editorFooter}>
          <Toggle
            name="status"
            label="公開する"
            onLabel="公開"
            offLabel="下書き"
            checked={form.status === "published"}
            onChange={(event) =>
              update({
                status: (event.currentTarget.checked
                  ? "published"
                  : "draft") satisfies PublishStatus,
              })
            }
            description={errors.status?.join(" ")}
            disabled={pending}
          />
          <div className={styles.editorActions}>
            {dirty ? <span className={styles.muted}>保存していない変更があります</span> : null}
            <Button type="submit" loading={pending} disabled={mediaPending}>
              {saved ? "保存" : "作成"}
            </Button>
          </div>
        </div>
      </form>
      <ConfirmDialog
        id="product-thumbnail-delete-dialog"
        open={deletingThumbnail !== null}
        onClose={() => setDeletingThumbnail(null)}
        onConfirm={confirmDeleteThumbnail}
        title="サムネイルを削除しますか?"
        description="「保存」を待たずに、すぐに画像を削除します。元に戻せません。編集中のほかの項目はそのまま残ります。"
        confirmLabel="削除する"
        tone="danger"
      >
        <div className={productStyles.thumbnailDeleteBody}>
          {deletingThumbnail ? (
            <img className={productStyles.thumbnailImage} src={deletingThumbnail.url} alt="" />
          ) : null}
          {thumbnailDeleteError ? (
            <p className={styles.alert} role="alert">
              削除できませんでした: {thumbnailDeleteError}
            </p>
          ) : null}
        </div>
      </ConfirmDialog>
      <Toaster />
    </div>
  );
};
