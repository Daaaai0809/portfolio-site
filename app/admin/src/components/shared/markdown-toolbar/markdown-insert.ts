/** 本文の入力欄の状態 (値と選択範囲) */
export type EditorState = {
  value: string;
  /** 選択の開始位置 */
  start: number;
  /** 選択の終了位置 (選択していなければ start と同じ) */
  end: number;
};

/**
 * 挿入の結果: [replaceStart, replaceEnd) を text に置き換え、text の中の [selectStart, selectEnd) を選択する
 * NOTE: ブラウザの「元に戻す」で戻せるよう、値をまるごと差し替えるのではなく範囲の置き換えで表す
 */
export type Insertion = {
  replaceStart: number;
  replaceEnd: number;
  text: string;
  selectStart: number;
  selectEnd: number;
};

export type MarkdownSyntax =
  | "bulletList"
  | "orderedList"
  | "taskList"
  | "table"
  | "inlineCode"
  | "codeBlock"
  | "inlineMath"
  | "blockMath"
  | "linkCard"
  | "footnote"
  | "details";

/** 選択した文字を before / after で囲む。選択していなければ placeholder を入れて選択する */
const wrap = (
  { value, start, end }: EditorState,
  before: string,
  after: string,
  placeholder: string,
): Insertion => {
  const inner = value.slice(start, end) || placeholder;
  return {
    replaceStart: start,
    replaceEnd: end,
    text: `${before}${inner}${after}`,
    selectStart: before.length,
    selectEnd: before.length + inner.length,
  };
};

/** 前後と空行で区切るのに足りない改行 */
const blockPadding = (value: string, start: number, end: number) => {
  const before = value.slice(0, start);
  const after = value.slice(end);
  const leading =
    before === "" || before.endsWith("\n\n") ? "" : before.endsWith("\n") ? "\n" : "\n\n";
  const trailing =
    after === "" || after.startsWith("\n\n") ? "" : after.startsWith("\n") ? "\n" : "\n\n";
  return { leading, trailing };
};

/**
 * ブロック (コード・数式・表など) を前後の段落と空行で区切って挿入する
 * body の中の [selectFrom, selectTo) を選択する
 */
const block = (
  { value, start, end }: EditorState,
  body: string,
  selectFrom: number,
  selectTo: number,
): Insertion => {
  const { leading, trailing } = blockPadding(value, start, end);
  return {
    replaceStart: start,
    replaceEnd: end,
    text: `${leading}${body}${trailing}`,
    selectStart: leading.length + selectFrom,
    selectEnd: leading.length + selectTo,
  };
};

/** 選択した文字を中身にしたブロック。選択していなければ placeholder を中身にして選択する */
const fence = (state: EditorState, open: string, close: string, placeholder: string) => {
  const inner = state.value.slice(state.start, state.end) || placeholder;
  const body = `${open}\n${inner}\n${close}`;
  return block(state, body, open.length + 1, open.length + 1 + inner.length);
};

/** 選択範囲を含む行のそれぞれに prefix(行番号) を付ける。空の行だけなら placeholder の項目を作る */
const prefixLines = (
  state: EditorState,
  prefix: (index: number) => string,
  placeholder: string,
): Insertion => {
  const { value, start, end } = state;
  const lineStart = value.lastIndexOf("\n", start - 1) + 1;
  const nextBreak = value.indexOf("\n", end);
  const lineEnd = nextBreak === -1 ? value.length : nextBreak;
  const lines = value.slice(lineStart, lineEnd).split("\n");
  if (lines.every((line) => line.trim() === "")) {
    const first = prefix(0);
    return block(
      { value, start: lineStart, end: lineEnd },
      `${first}${placeholder}`,
      first.length,
      first.length + placeholder.length,
    );
  }
  // NOTE: 番号付きリストの番号は空行を数えない
  let count = 0;
  const text = lines
    .map((line) => (line.trim() === "" ? line : `${prefix(count++)}${line}`))
    .join("\n");
  return {
    replaceStart: lineStart,
    replaceEnd: lineEnd,
    text,
    selectStart: text.length,
    selectEnd: text.length,
  };
};

/** 本文にある脚注の番号の次の番号 */
const nextFootnoteNumber = (value: string): number => {
  const numbers = [...value.matchAll(/\[\^(\d+)\]/g)].map((match) => Number(match[1]));
  return numbers.length === 0 ? 1 : Math.max(...numbers) + 1;
};

const TABLE = "| 見出し | 見出し |\n| --- | --- |\n| 内容 | 内容 |";
const DETAILS_SUMMARY = "タイトル";

/** 記法を挿入する (選択した文字があれば、その文字に記法を当てる) */
export const insertMarkdown = (state: EditorState, syntax: MarkdownSyntax): Insertion => {
  switch (syntax) {
    case "bulletList":
      return prefixLines(state, () => "- ", "項目");
    case "orderedList":
      return prefixLines(state, (index) => `${index + 1}. `, "項目");
    case "taskList":
      return prefixLines(state, () => "- [ ] ", "やること");
    case "table":
      // NOTE: 最初の見出しを選択し、そのまま書き換えられるようにする
      return block(state, TABLE, 2, 2 + "見出し".length);
    case "inlineCode":
      return wrap(state, "`", "`", "code");
    case "codeBlock": {
      // NOTE: 言語名を選択し、そのまま書き換えられるようにする (例: ts / sh)
      const inner = state.value.slice(state.start, state.end) || "";
      const language = "言語";
      return block(state, `\`\`\`${language}\n${inner}\n\`\`\``, 3, 3 + language.length);
    }
    case "inlineMath":
      return wrap(state, "$", "$", "x^2");
    case "blockMath":
      return fence(state, "$$", "$$", "E = mc^2");
    case "linkCard": {
      // NOTE: URL だけの行がリンクカードになる。選択した文字は URL として使う
      const url = state.value.slice(state.start, state.end).trim() || "https://";
      return block(state, url, 0, url.length);
    }
    case "footnote": {
      const number = nextFootnoteNumber(state.value);
      const marker = `[^${number}]`;
      const content = "脚注の内容";
      // NOTE: 本文の位置に参照を、末尾に脚注の定義を置く (1 回の置き換えで「元に戻す」も 1 回で戻る)
      const rest = state.value.slice(state.end);
      const separator = rest.endsWith("\n\n") ? "" : rest.endsWith("\n") ? "\n" : "\n\n";
      const definition = `${marker}: ${content}`;
      const text = `${marker}${rest}${separator}${definition}`;
      const selectStart = text.length - content.length;
      // NOTE: 選択した文字は残し、その直後に参照を置く
      return {
        replaceStart: state.end,
        replaceEnd: state.value.length,
        text,
        selectStart,
        selectEnd: text.length,
      };
    }
    case "details": {
      const inner = state.value.slice(state.start, state.end) || "折りたたむ内容";
      const open = `<details>\n<summary>${DETAILS_SUMMARY}</summary>\n\n`;
      const body = `${open}${inner}\n\n</details>`;
      const summaryStart = "<details>\n<summary>".length;
      return block(state, body, summaryStart, summaryStart + DETAILS_SUMMARY.length);
    }
  }
};

/** 画像の記法の説明 ([] の中) に使えない文字を除く */
const toAlt = (text: string): string =>
  text
    .replace(/[[\]\n\r]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/**
 * アップロードしたメディア (画像・動画) を、ラベル付きの画像の記法 `![説明](URL){ラベル}` の段落として挿入する
 * 説明は選択していた文字 (なければ fallbackAlt) にする。ラベルは仮の文字にし、書き換えられるよう選択する
 * NOTE: 動画のファイル (mp4 / webm) も画像の記法で書く。表示するときに <video> になる
 */
export const insertMedia = (state: EditorState, url: string, fallbackAlt: string): Insertion => {
  const alt = toAlt(state.value.slice(state.start, state.end)) || toAlt(fallbackAlt) || "説明";
  const label = "ラベル";
  const media = `![${alt}](${url}){${label}}`;
  const labelEnd = media.length - 1;
  return block(state, media, labelEnd - label.length, labelEnd);
};

/** URL だけの行 (YouTube の埋め込みなど) を挿入し、カーソルを行の末尾に置く */
export const insertUrlLine = (state: EditorState, url: string): Insertion =>
  block(state, url, url.length, url.length);
