import { parseYouTubeUrl } from "@portfolio/markdown";
import {
  IMAGE_CONTENT_TYPES,
  MAX_IMAGE_SIZE,
  MAX_VIDEO_SIZE,
  type Result,
  VIDEO_EXTENSIONS,
} from "@portfolio/schema";
import { Button, Input, Tooltip, toast } from "@portfolio/ui/components";
import { type KeyboardEvent, type ReactNode, type RefObject, useRef, useState } from "react";
import * as styles from "../../../styles/contents.css";
import {
  type EditorState,
  type Insertion,
  insertMarkdown,
  insertMedia,
  insertUrlLine,
  type MarkdownSyntax,
} from "./markdown-insert";

/** 16 × 16 の線のアイコン */
const Icon = ({ children }: { children: ReactNode }) => (
  <svg
    viewBox="0 0 16 16"
    width="16"
    height="16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

/** アイコンの中の小さな文字 (番号・記号) */
const Glyph = ({
  x,
  y,
  size = 6,
  children,
}: {
  x: number;
  y: number;
  size?: number;
  children: string;
}) => (
  <text
    x={x}
    y={y}
    fontSize={size}
    fill="currentColor"
    stroke="none"
    fontFamily="sans-serif"
    fontWeight="700"
  >
    {children}
  </text>
);

type ToolbarItem = { syntax: MarkdownSyntax; label: string; icon: ReactNode };

/** ボタンの並び (間に区切りを入れるグループ) */
const GROUPS: readonly (readonly ToolbarItem[])[] = [
  [
    {
      syntax: "bulletList",
      label: "箇条書き",
      icon: (
        <Icon>
          <circle cx="2.5" cy="4" r="0.9" fill="currentColor" />
          <circle cx="2.5" cy="8" r="0.9" fill="currentColor" />
          <circle cx="2.5" cy="12" r="0.9" fill="currentColor" />
          <path d="M6 4h8M6 8h8M6 12h8" />
        </Icon>
      ),
    },
    {
      syntax: "orderedList",
      label: "番号付きリスト",
      icon: (
        <Icon>
          <Glyph x={0.5} y={6}>
            1
          </Glyph>
          <Glyph x={0.5} y={13.5}>
            2
          </Glyph>
          <path d="M6 4h8M6 11.5h8" />
        </Icon>
      ),
    },
    {
      syntax: "taskList",
      label: "タスクリスト",
      icon: (
        <Icon>
          <rect x="1.5" y="2.5" width="4" height="4" rx="0.8" />
          <path d="m2.4 4.6 1 1 1.6-2" />
          <rect x="1.5" y="9.5" width="4" height="4" rx="0.8" />
          <path d="M8 4.5h6M8 11.5h6" />
        </Icon>
      ),
    },
    {
      syntax: "table",
      label: "表",
      icon: (
        <Icon>
          <rect x="1.5" y="2.5" width="13" height="11" rx="1" />
          <path d="M1.5 6h13M1.5 9.75h13M6 2.5v11M10.5 2.5v11" />
        </Icon>
      ),
    },
  ],
  [
    {
      syntax: "inlineCode",
      label: "インラインコード",
      icon: (
        <Icon>
          <path d="M5.5 4 1.5 8l4 4M10.5 4l4 4-4 4" />
        </Icon>
      ),
    },
    {
      syntax: "codeBlock",
      label: "コードブロック",
      icon: (
        <Icon>
          <rect x="1.5" y="2" width="13" height="12" rx="1.5" />
          <path d="M6 6 4 8l2 2M10 6l2 2-2 2" />
        </Icon>
      ),
    },
    {
      syntax: "inlineMath",
      label: "数式 (インライン)",
      icon: (
        <Icon>
          <path d="M1.5 9h2l2 4.5 3.5-11h5.5" />
          <path d="m10 8 3.5 4.5M13.5 8 10 12.5" />
        </Icon>
      ),
    },
    {
      syntax: "blockMath",
      label: "数式 (ブロック)",
      icon: (
        <Icon>
          <rect x="1.5" y="1.5" width="13" height="13" rx="1.5" />
          <path d="M11 4.5H5.5L8.5 8l-3 3.5H11" />
        </Icon>
      ),
    },
  ],
  [
    {
      syntax: "linkCard",
      label: "リンクカード (URL だけの行)",
      icon: (
        <Icon>
          <rect x="1.5" y="3" width="13" height="10" rx="1.5" />
          <path d="M4.5 6.5h4M4.5 9.5h2.5" />
          <rect x="10" y="5.5" width="2.5" height="5" rx="0.5" />
        </Icon>
      ),
    },
    {
      syntax: "footnote",
      label: "脚注",
      icon: (
        <Icon>
          <path d="M1.5 6h7M1.5 9.5h7M1.5 13h4" />
          <Glyph x={10} y={7} size={7}>
            1
          </Glyph>
        </Icon>
      ),
    },
    {
      syntax: "details",
      label: "折りたたみ (details)",
      icon: (
        <Icon>
          <path d="m2 3.5 3 2-3 2Z" fill="currentColor" />
          <path d="M7.5 5.5h7M4.5 10h10M4.5 13h7" />
        </Icon>
      ),
    },
  ],
];

/** メディアの種類 (ファイルを選んでアップロードする) */
type MediaKind = "image" | "video";

const MEDIA = {
  image: {
    label: "画像",
    contentTypes: IMAGE_CONTENT_TYPES as readonly string[],
    maxSize: MAX_IMAGE_SIZE,
    formats: "PNG / JPEG / WebP / SVG",
    icon: (
      <Icon>
        <rect x="1.5" y="2.5" width="13" height="11" rx="1.5" />
        <circle cx="5.5" cy="6" r="1.2" />
        <path d="m1.5 12 4-4 3 3 2-2 4 4" />
      </Icon>
    ),
  },
  video: {
    label: "動画",
    contentTypes: Object.keys(VIDEO_EXTENSIONS) as readonly string[],
    maxSize: MAX_VIDEO_SIZE,
    formats: "MP4 / WebM",
    icon: (
      <Icon>
        <rect x="1.5" y="3" width="9" height="10" rx="1.5" />
        <path d="m10.5 7 4-2.5v7l-4-2.5" />
      </Icon>
    ),
  },
} as const satisfies Record<MediaKind, unknown>;

const YOUTUBE_ICON = (
  <Icon>
    <rect x="1" y="3" width="14" height="10" rx="3" />
    <path d="m6.5 5.8 3.8 2.2-3.8 2.2Z" fill="currentColor" />
  </Icon>
);

const megabytes = (bytes: number) => `${bytes / 1024 / 1024}MB`;

/** 選んだファイルを送る前に確かめる (形式・サイズ)。問題があればその内容を返す */
const checkFile = (kind: MediaKind, file: File): string | null => {
  const media = MEDIA[kind];
  if (!media.contentTypes.includes(file.type)) return `${media.formats} のファイルを選んでください`;
  if (file.size === 0) return "ファイルが空です";
  if (file.size > media.maxSize) {
    return `ファイルサイズは ${megabytes(media.maxSize)} 以下にしてください`;
  }
  return null;
};

/** ファイル名から拡張子を除いた名前 (画像の記法の説明の初期値) */
const baseName = (name: string) => name.replace(/\.[^.]+$/, "");

const YOUTUBE_INPUT_ID = "markdown-toolbar-youtube";

export type MarkdownToolbarProps = {
  /** 記法を挿入する本文の入力欄 */
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  /** 挿入した後の本文 (ブラウザが入力イベントを出さなかったときに反映する) */
  onChange: (value: string) => void;
  /** 操作の対象の入力欄の id (aria-controls) */
  controls: string;
  disabled?: boolean;
  /**
   * 本文に挿入するメディア (画像・動画) の保存先。保存した配信 URL をラベル付きの画像の記法で挿入する
   * 省略すると「画像」「動画」のボタンを出さない
   */
  uploadMedia?: (file: File) => Promise<Result<{ url: string }>>;
};

/**
 * 本文の記法の挿入ボタン (リスト・表・コード・数式・リンクカード・脚注・折りたたみ・画像・動画・YouTube)
 *
 * - カーソルの位置に挿入する。文字を選択していれば、その文字に記法を当てる
 * - 挿入はブラウザの入力として行い、「元に戻す」(Ctrl / ⌘ + Z) で戻せるようにする
 * - 画像・動画はファイルを選んでアップロードし、終わった時点のカーソルの位置にラベル付きの画像の記法で挿入する
 * - YouTube は URL を入力して、URL だけの行として挿入する (表示するときに埋め込みになる)
 */
export const MarkdownToolbar = ({
  textareaRef,
  onChange,
  controls,
  disabled,
  uploadMedia,
}: MarkdownToolbarProps) => {
  const [uploading, setUploading] = useState<MediaKind | null>(null);
  const fileInputs = {
    image: useRef<HTMLInputElement>(null),
    video: useRef<HTMLInputElement>(null),
  };
  const [youTubeOpen, setYouTubeOpen] = useState(false);
  const [youTubeUrl, setYouTubeUrl] = useState("");
  const [youTubeError, setYouTubeError] = useState<string | null>(null);

  /** 入力欄のいまの値と選択範囲から挿入する内容を決めて、挿入する */
  const apply = (compute: (state: EditorState) => Insertion) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const { value, selectionStart: start, selectionEnd: end } = textarea;
    const insertion = compute({ value, start, end });
    textarea.focus();
    textarea.setSelectionRange(insertion.replaceStart, insertion.replaceEnd);
    // NOTE: execCommand("insertText") は非推奨だが、textarea の「元に戻す」の履歴に残せる唯一の方法。
    //       使えないブラウザでは値を直接置き換える (その場合は「元に戻す」で戻せない)。
    //       execCommand はフォーカスのある要素に入力するため、本文にフォーカスできないとき
    //       (アップロード中にプレビューへ切り替え、本文の欄が隠れているときなど) も値を直接置き換える
    const inserted =
      document.activeElement === textarea &&
      document.execCommand("insertText", false, insertion.text);
    if (!inserted) {
      textarea.setRangeText(insertion.text, insertion.replaceStart, insertion.replaceEnd);
      onChange(textarea.value);
    }
    textarea.setSelectionRange(
      insertion.replaceStart + insertion.selectStart,
      insertion.replaceStart + insertion.selectEnd,
    );
  };

  const insert = (syntax: MarkdownSyntax) => apply((state) => insertMarkdown(state, syntax));

  const upload = async (kind: MediaKind, file: File) => {
    if (!uploadMedia) return;
    const problem = checkFile(kind, file);
    if (problem) {
      toast.danger(problem, { title: `${MEDIA[kind].label}をアップロードできません` });
      return;
    }
    setUploading(kind);
    try {
      const result = await uploadMedia(file);
      if (!result.ok) {
        const detail = result.error.fieldErrors?.data?.join(" ");
        toast.danger(detail ? `${result.error.message} (${detail})` : result.error.message, {
          title: `${MEDIA[kind].label}をアップロードできませんでした`,
        });
        return;
      }
      apply((state) => insertMedia(state, result.data.url, baseName(file.name)));
    } finally {
      setUploading(null);
    }
  };

  const closeYouTube = () => {
    setYouTubeOpen(false);
    setYouTubeUrl("");
    setYouTubeError(null);
  };

  const insertYouTube = () => {
    // NOTE: 保存中に挿入すると、保存した本文に入らず、保存の結果で消えるため挿入しない
    if (disabled) return;
    const url = youTubeUrl.trim();
    if (!parseYouTubeUrl(url)) {
      setYouTubeError("YouTube の動画の URL を入力してください (例: https://youtu.be/...)");
      return;
    }
    closeYouTube();
    apply((state) => insertUrlLine(state, url));
  };

  const onYouTubeKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    // NOTE: エディタの <form> の中にあるため、Enter はブログの保存ではなく YouTube の挿入にする
    if (event.key === "Enter") {
      event.preventDefault();
      insertYouTube();
    } else if (event.key === "Escape") {
      event.preventDefault();
      closeYouTube();
      textareaRef.current?.focus();
    }
  };

  const mediaButton = (kind: MediaKind) => (
    <Tooltip
      key={kind}
      content={
        uploading === kind
          ? `${MEDIA[kind].label}をアップロード中…`
          : `${MEDIA[kind].label} (${MEDIA[kind].formats}、${megabytes(MEDIA[kind].maxSize)} まで)`
      }
    >
      <button
        type="button"
        className={styles.toolbarButton}
        aria-label={MEDIA[kind].label}
        aria-busy={uploading === kind || undefined}
        disabled={disabled || uploading !== null}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => fileInputs[kind].current?.click()}
      >
        {uploading === kind ? (
          <span className={styles.toolbarSpinner} aria-hidden="true" />
        ) : (
          MEDIA[kind].icon
        )}
      </button>
    </Tooltip>
  );

  return (
    <div className={styles.toolbarArea}>
      <div
        className={styles.toolbar}
        role="toolbar"
        aria-label="記法の挿入"
        aria-controls={controls}
      >
        {GROUPS.map((group, index) => (
          // NOTE: グループの並びは固定のため、index を key にする
          <div key={index} className={styles.toolbarGroup}>
            {group.map((item) => (
              <Tooltip key={item.syntax} content={item.label}>
                <button
                  type="button"
                  className={styles.toolbarButton}
                  aria-label={item.label}
                  disabled={disabled}
                  // NOTE: ボタンを押しても入力欄の選択範囲が消えないよう、フォーカスを移さない
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => insert(item.syntax)}
                >
                  {item.icon}
                </button>
              </Tooltip>
            ))}
          </div>
        ))}
        <div className={styles.toolbarGroup}>
          {uploadMedia ? (["image", "video"] as const).map(mediaButton) : null}
          <Tooltip content="YouTube の動画">
            <button
              type="button"
              className={styles.toolbarButton}
              aria-label="YouTube の動画"
              aria-expanded={youTubeOpen}
              aria-controls={YOUTUBE_INPUT_ID}
              disabled={disabled}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => (youTubeOpen ? closeYouTube() : setYouTubeOpen(true))}
            >
              {YOUTUBE_ICON}
            </button>
          </Tooltip>
        </div>
        {uploading ? (
          <span className={styles.toolbarStatus} role="status">
            {MEDIA[uploading].label}をアップロードしています…
          </span>
        ) : null}
      </div>
      {(["image", "video"] as const).map((kind) => (
        <input
          key={kind}
          ref={fileInputs[kind]}
          type="file"
          accept={MEDIA[kind].contentTypes.join(",")}
          hidden
          aria-hidden="true"
          tabIndex={-1}
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            // NOTE: 同じファイルを選び直しても change が発火するよう、選択を空に戻す
            event.currentTarget.value = "";
            if (file) void upload(kind, file);
          }}
        />
      ))}
      {youTubeOpen ? (
        <div className={styles.youTubeForm}>
          <div className={styles.keywordRow}>
            <Input
              id={YOUTUBE_INPUT_ID}
              value={youTubeUrl}
              placeholder="https://www.youtube.com/watch?v=..."
              aria-label="YouTube の動画の URL"
              aria-invalid={youTubeError ? "true" : undefined}
              aria-describedby={youTubeError ? `${YOUTUBE_INPUT_ID}-error` : undefined}
              onChange={(event) => {
                setYouTubeUrl(event.currentTarget.value);
                setYouTubeError(null);
              }}
              onKeyDown={onYouTubeKeyDown}
              disabled={disabled}
              autoFocus
            />
            <Button
              variant="secondary"
              onClick={insertYouTube}
              disabled={disabled || !youTubeUrl.trim()}
            >
              挿入
            </Button>
            <Button variant="ghost" onClick={closeYouTube}>
              キャンセル
            </Button>
          </div>
          {youTubeError ? (
            <p id={`${YOUTUBE_INPUT_ID}-error`} className={styles.fieldError} role="alert">
              {youTubeError}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};
