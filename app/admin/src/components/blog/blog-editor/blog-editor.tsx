import type { FieldErrors, PublishStatus } from "@portfolio/schema";
import { Button, Textarea, TextField, Toaster, Toggle, toast } from "@portfolio/ui/components";
import { type FormEvent, useRef, useState } from "react";
import type { BlogTag } from "../../../domain/blog/blog";
import { BlogApiClient, type IBlogApiClient } from "../../../repositories/blog/blogApiClient";
import { type ITagApiClient, TagApiClient } from "../../../repositories/tag/tagApiClient";
import * as styles from "../../../styles/contents.css";
import type { BlogRequest, BlogResponse } from "../../../controller/blog/schema";
import { type LinkComponent, PlainLink } from "../../link";
import { MarkdownPreview } from "../../shared/markdown-preview/markdown-preview";
import { formatDateTime, STATUS_LABEL } from "../../shared/format";
import { BLOGS_PATH } from "../shared/list-query";
import { MarkdownToolbar } from "../../shared/markdown-toolbar/markdown-toolbar";
import { NewTagField } from "../new-tag-field/new-tag-field";
import { useLeaveGuard } from "../../shared/use-leave-guard";
import { ChipPicker } from "../../shared/chip-picker/chip-picker";

export type BlogEditorProps = {
  /** 編集するブログ。未指定なら新規作成 */
  blog?: BlogResponse;
  /** 付けられるタグ (タグ名の順) */
  tags: readonly BlogTag[];
  /** 新規作成で保存したとき (アプリでは作成したブログの編集ページに移る) */
  onCreated: (blog: BlogResponse) => void;
  /** 保存先。省略時は admin の API ルート (Storybook ではモックを渡す) */
  api?: IBlogApiClient;
  /** タグの保存先 (エディタからタグを作る)。省略時は admin の API ルート */
  tagApi?: Pick<ITagApiClient, "create">;
  linkComponent?: LinkComponent;
};

/** 保存先の既定 (admin の API ルート) */
const defaultApi: IBlogApiClient = new BlogApiClient();
const defaultTagApi: Pick<ITagApiClient, "create"> = new TagApiClient();

/** タグの一覧と同じ順 (タグ名の順) に並べる */
const byName = (a: BlogTag, b: BlogTag) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);

type Tab = "edit" | "preview";

const toForm = (blog?: BlogResponse): BlogRequest => ({
  title: blog?.title ?? "",
  body: blog?.body ?? "",
  status: blog?.status ?? "draft",
  tagIds: blog?.tags.map((tag) => tag.id) ?? [],
});

const sameForm = (a: BlogRequest, b: BlogRequest) =>
  a.title === b.title &&
  a.body === b.body &&
  a.status === b.status &&
  a.tagIds.length === b.tagIds.length &&
  a.tagIds.every((id, index) => id === b.tagIds[index]);

/** 要約がまだないときの説明 */
const summaryPlaceholder = ({ status }: BlogResponse) =>
  status === "published"
    ? "まだありません。保存すると自動で生成します (数秒後にページを再読み込みすると表示します)。"
    : "公開すると自動で生成します。";

const BODY_ID = "blog-body";
const SUMMARY_LABEL_ID = "blog-summary-label";
const TAGS_ERROR_ID = "blog-tags-error";

/**
 * ブログのエディタ (作成・編集)
 *
 * - タイトル・本文 (Markdown)・タグ (複数選択)・公開状態 (トグル)
 * - 本文は「編集 / プレビュー」のタブで切り替える。プレビューは公開サイトと同じ変換結果
 * - AI で生成した要約 (RSS の一覧に載る) を本文の下に表示する。編集はできず、本文を変えて保存すると生成し直される
 * - 入力の誤りはフィールドごとに表示し、保存の結果はトーストで知らせる
 * - 保存していない変更があるときは、ページを離れる前にブラウザが確認する
 */
export const BlogEditor = ({
  blog,
  tags: initialTags,
  onCreated,
  api = defaultApi,
  tagApi = defaultTagApi,
  linkComponent: Link = PlainLink,
}: BlogEditorProps) => {
  /** 保存済みの内容 */
  const [saved, setSaved] = useState<BlogResponse | undefined>(blog);
  const [form, setForm] = useState<BlogRequest>(() => toForm(blog));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [pending, setPending] = useState(false);
  /** エディタからタグを作っている途中か (作ったタグを選ぶ前に保存すると、そのタグが付かないため保存させない) */
  const [tagPending, setTagPending] = useState(false);
  /**
   * 本文のメディア (画像・動画) をアップロードしている途中か
   * (挿入する前に保存すると、新規作成では挿入する前にページを移り、編集では保存の結果で挿入した本文を上書きするため保存させない)
   */
  const [mediaPending, setMediaPending] = useState(false);
  const [tab, setTab] = useState<Tab>("edit");
  /** 付けられるタグ (エディタから作ったタグを加える) */
  const [tags, setTags] = useState<readonly BlogTag[]>(initialTags);
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  const dirty = !sameForm(form, toForm(saved));

  useLeaveGuard(dirty);

  const update = (next: Partial<BlogRequest>) => setForm((current) => ({ ...current, ...next }));

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // NOTE: タイトル欄の Enter でも送信されるため、ボタンを押せなくするだけでなくここでも止める
    if (tagPending || mediaPending) return;
    setPending(true);
    try {
      const result = saved ? await api.update(saved.id, form) : await api.create(form);
      if (!result.ok) {
        const fieldErrors = result.error.fieldErrors ?? {};
        setErrors(fieldErrors);
        // NOTE: 本文の誤りはプレビュー中だと見えないため、編集のタブに戻す
        if (fieldErrors.body) setTab("edit");
        toast.danger(result.error.message, { title: "保存できませんでした" });
        return;
      }
      setErrors({});
      setSaved(result.data);
      setForm(toForm(result.data));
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

  const bodyErrors = errors.body ?? [];
  const tagErrors = errors.tagIds ?? [];

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>{saved ? "ブログを編集" : "ブログを書く"}</h1>
        <Link className={styles.titleLink} href={BLOGS_PATH}>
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

        <div className={styles.bodyField}>
          <div className={styles.bodyHeader}>
            <label className={styles.fieldLabel} htmlFor={BODY_ID}>
              本文 (Markdown)
            </label>
            <div className={styles.tabs} role="tablist" aria-label="本文の表示">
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
                  id={`blog-tab-${value}`}
                  aria-selected={tab === value}
                  aria-controls={`blog-panel-${value}`}
                  className={styles.tab}
                  onClick={() => setTab(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div
            id="blog-panel-edit"
            role="tabpanel"
            aria-labelledby="blog-tab-edit"
            hidden={tab !== "edit"}
            className={styles.bodyPanel}
          >
            <MarkdownToolbar
              textareaRef={bodyRef}
              onChange={(body) => update({ body })}
              controls={BODY_ID}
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
              ref={bodyRef}
              id={BODY_ID}
              name="body"
              className={styles.bodyInput}
              value={form.body}
              onChange={(event) => update({ body: event.currentTarget.value })}
              aria-required="true"
              aria-invalid={bodyErrors.length > 0 ? "true" : undefined}
              aria-describedby={bodyErrors.length > 0 ? `${BODY_ID}-error` : undefined}
              disabled={pending}
            />
          </div>
          {tab === "preview" ? (
            <div id="blog-panel-preview" role="tabpanel" aria-labelledby="blog-tab-preview">
              <MarkdownPreview
                title={form.title}
                body={form.body}
                label="本文のプレビュー"
                emptyMessage="本文を入力するとここに表示します。"
                api={api}
              />
            </div>
          ) : null}
          {bodyErrors.length > 0 ? (
            <p id={`${BODY_ID}-error`} className={styles.fieldError}>
              {bodyErrors.join(" ")}
            </p>
          ) : null}
        </div>

        {saved ? (
          <section className={styles.editorSummary} aria-labelledby={SUMMARY_LABEL_ID}>
            <h2 className={styles.fieldLabel} id={SUMMARY_LABEL_ID}>
              要約 (AI で自動生成・RSS に掲載)
            </h2>
            <p className={styles.editorSummaryText}>
              {saved.summary ?? <span className={styles.muted}>{summaryPlaceholder(saved)}</span>}
            </p>
          </section>
        ) : null}

        <div className={styles.bodyField}>
          <span className={styles.fieldLabel} id="blog-tags-label">
            タグ
          </span>
          <ChipPicker
            items={tags}
            emptyMessage="タグはまだありません。"
            selected={form.tagIds}
            label="付けるタグ"
            describedBy={tagErrors.length > 0 ? TAGS_ERROR_ID : undefined}
            onChange={(tagIds) => update({ tagIds })}
            disabled={pending}
          />
          {tagErrors.length > 0 ? (
            <p id={TAGS_ERROR_ID} className={styles.fieldError}>
              {tagErrors.join(" ")}
            </p>
          ) : null}
          <NewTagField
            api={tagApi}
            onCreated={(tag) => {
              setTags((list) => [...list, tag].sort(byName));
              // NOTE: 作ったタグはこのブログに付けるために作ったものとして、選んだ状態にする
              setForm((current) => ({ ...current, tagIds: [...current.tagIds, tag.id] }));
              toast.success(`タグ「${tag.name}」を追加しました`);
            }}
            onPendingChange={setTagPending}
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
            <Button type="submit" loading={pending} disabled={tagPending || mediaPending}>
              {saved ? "保存" : "作成"}
            </Button>
          </div>
        </div>
      </form>
      <Toaster />
    </div>
  );
};
