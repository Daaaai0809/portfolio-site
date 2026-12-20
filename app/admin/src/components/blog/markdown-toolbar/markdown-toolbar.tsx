import { Tooltip } from "@portfolio/ui/components";
import type { ReactNode, RefObject } from "react";
import * as styles from "../../../styles/blogs.css";
import { insertMarkdown, type MarkdownSyntax } from "./markdown-insert";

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

export type MarkdownToolbarProps = {
  /** 記法を挿入する本文の入力欄 */
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  /** 挿入した後の本文 (ブラウザが入力イベントを出さなかったときに反映する) */
  onChange: (value: string) => void;
  /** 操作の対象の入力欄の id (aria-controls) */
  controls: string;
  disabled?: boolean;
};

/**
 * 本文の記法の挿入ボタン (リスト・表・コード・数式・リンクカード・脚注・折りたたみ)
 *
 * - カーソルの位置に挿入する。文字を選択していれば、その文字に記法を当てる
 * - 挿入はブラウザの入力として行い、「元に戻す」(Ctrl / ⌘ + Z) で戻せるようにする
 */
export const MarkdownToolbar = ({
  textareaRef,
  onChange,
  controls,
  disabled,
}: MarkdownToolbarProps) => {
  const insert = (syntax: MarkdownSyntax) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const { value, selectionStart: start, selectionEnd: end } = textarea;
    const insertion = insertMarkdown({ value, start, end }, syntax);
    textarea.focus();
    textarea.setSelectionRange(insertion.replaceStart, insertion.replaceEnd);
    // NOTE: execCommand("insertText") は非推奨だが、textarea の「元に戻す」の履歴に残せる唯一の方法。
    //       使えないブラウザでは値を直接置き換える (その場合は「元に戻す」で戻せない)
    const inserted = document.execCommand("insertText", false, insertion.text);
    if (!inserted) {
      textarea.setRangeText(insertion.text, insertion.replaceStart, insertion.replaceEnd);
      onChange(textarea.value);
    }
    textarea.setSelectionRange(
      insertion.replaceStart + insertion.selectStart,
      insertion.replaceStart + insertion.selectEnd,
    );
  };

  return (
    <div className={styles.toolbar} role="toolbar" aria-label="記法の挿入" aria-controls={controls}>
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
    </div>
  );
};
