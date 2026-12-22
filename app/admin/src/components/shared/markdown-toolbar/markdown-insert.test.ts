import { describe, expect, test } from "bun:test";
import {
  type EditorState,
  type Insertion,
  insertMarkdown,
  insertMedia,
  insertUrlLine,
  type MarkdownSyntax,
} from "./markdown-insert";

/** 挿入した後の値と選択している文字 */
const apply = (state: EditorState, syntax: MarkdownSyntax) => {
  const insertion: Insertion = insertMarkdown(state, syntax);
  const value =
    state.value.slice(0, insertion.replaceStart) +
    insertion.text +
    state.value.slice(insertion.replaceEnd);
  const start = insertion.replaceStart + insertion.selectStart;
  const end = insertion.replaceStart + insertion.selectEnd;
  return { value, selected: value.slice(start, end) };
};

/** `|` をカーソル (選択なし)、`[` `]` を選択範囲として状態を作る */
const at = (text: string): EditorState => {
  if (text.includes("|")) {
    const start = text.indexOf("|");
    return { value: text.replace("|", ""), start, end: start };
  }
  const start = text.indexOf("[");
  const end = text.indexOf("]") - 1;
  return { value: text.replace("[", "").replace("]", ""), start, end };
};

describe("insertMarkdown", () => {
  test("インラインの記法は選択した文字を囲む。選択していなければ仮の文字を入れて選択する", () => {
    expect(apply(at("値は [a + b] です"), "inlineCode")).toEqual({
      value: "値は `a + b` です",
      selected: "a + b",
    });
    expect(apply(at("式 |"), "inlineMath")).toEqual({ value: "式 $x^2$", selected: "x^2" });
  });

  test("リストは選択範囲を含む行のそれぞれに付ける (空行は除く)", () => {
    expect(apply(at("[a\nb\n\nc]"), "orderedList").value).toBe("1. a\n2. b\n\n3. c");
    expect(apply(at("[a\nb]"), "bulletList").value).toBe("- a\n- b");
    expect(apply(at("やる|こと"), "taskList").value).toBe("- [ ] やること");
  });

  test("空の行でリストを挿入すると、仮の項目を作って選択する", () => {
    expect(apply(at("本文\n|"), "bulletList")).toEqual({
      value: "本文\n\n- 項目",
      selected: "項目",
    });
  });

  test("ブロックは前後の段落と空行で区切る", () => {
    expect(apply(at("前|後"), "table").value).toBe(
      "前\n\n| 見出し | 見出し |\n| --- | --- |\n| 内容 | 内容 |\n\n後",
    );
    expect(apply(at("前\n\n|"), "blockMath")).toEqual({
      value: "前\n\n$$\nE = mc^2\n$$",
      selected: "E = mc^2",
    });
  });

  test("コードブロックは選択した文字を中身にし、言語名を選択する", () => {
    expect(apply(at("[const a = 1;]"), "codeBlock")).toEqual({
      value: "```言語\nconst a = 1;\n```",
      selected: "言語",
    });
  });

  test("リンクカードは URL だけの行にする", () => {
    expect(apply(at("前 [https://example.com/] 後"), "linkCard").value).toBe(
      "前 \n\nhttps://example.com/\n\n 後",
    );
    expect(apply(at("|"), "linkCard")).toEqual({ value: "https://", selected: "https://" });
  });

  test("脚注は参照を置き、末尾に次の番号の定義を足して内容を選択する", () => {
    expect(apply(at("本文[^1]|です\n\n[^1]: 一つ目"), "footnote")).toEqual({
      value: "本文[^1][^2]です\n\n[^1]: 一つ目\n\n[^2]: 脚注の内容",
      selected: "脚注の内容",
    });
  });

  test("折りたたみは選択した文字を中身にし、タイトルを選択する", () => {
    expect(apply(at("[詳細]"), "details")).toEqual({
      value: "<details>\n<summary>タイトル</summary>\n\n詳細\n\n</details>",
      selected: "タイトル",
    });
  });
});

describe("insertMedia / insertUrlLine", () => {
  const applyInsertion = (state: EditorState, insertion: Insertion) => {
    const value =
      state.value.slice(0, insertion.replaceStart) +
      insertion.text +
      state.value.slice(insertion.replaceEnd);
    const start = insertion.replaceStart + insertion.selectStart;
    return { value, selected: value.slice(start, insertion.replaceStart + insertion.selectEnd) };
  };

  test("メディアは画像の記法の段落にし、ラベルを選択する (説明はファイル名から)", () => {
    const state = at("前|後");
    expect(
      applyInsertion(state, insertMedia(state, "https://a.example/blogs/x.mp4", "demo")),
    ).toEqual({
      value: "前\n\n!{ラベル}(https://a.example/blogs/x.mp4)[demo]\n\n後",
      selected: "ラベル",
    });
  });

  test("選択していた文字を説明にし、[] は除く", () => {
    const state: EditorState = { value: "図 [1]", start: 0, end: 6 };
    expect(applyInsertion(state, insertMedia(state, "https://a.example/x.png", "file")).value).toBe(
      "!{ラベル}(https://a.example/x.png)[図 1]",
    );
  });

  test("URL だけの行を挿入する", () => {
    const state = at("前|");
    expect(applyInsertion(state, insertUrlLine(state, "https://youtu.be/dQw4w9WgXcQ"))).toEqual({
      value: "前\n\nhttps://youtu.be/dQw4w9WgXcQ",
      selected: "",
    });
  });
});
