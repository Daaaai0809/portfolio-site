import type { Element, ElementContent, Root, RootContent } from "hast";
import type { Extension as FromMarkdownExtension } from "mdast-util-from-markdown";
import { decodeString } from "micromark-util-decode-string";
import type { Code, Construct, Extension as MicromarkExtension, State } from "micromark-util-types";
import type { Processor } from "unified";

declare module "micromark-util-types" {
  interface TokenTypeMap {
    mediaLabel: "mediaLabel";
    mediaLabelMarker: "mediaLabelMarker";
    mediaLabelText: "mediaLabelText";
  }
}

const OPEN = "{".charCodeAt(0);
const CLOSE = "}".charCodeAt(0);
const BACKSLASH = "\\".charCodeAt(0);

// NOTE: micromark は改行を -5〜-3 で表す
const isEnd = (code: Code): boolean => code === null || code < -2;

/**
 * 画像の直後の `{ラベル}` を読む。中の {} は、対になっているか `\` でエスケープしていれば使える。改行は使えない
 * 画像の直後でない・閉じていない `{` は、文字のまま残す
 */
const mediaLabel: Construct = {
  name: "mediaLabel",
  tokenize(effects, ok, nok) {
    // NOTE: 画像の記法は閉じた時点で image のまとまりになるため、直前のイベントで画像の直後か判定できる
    const afterImage = this.events.at(-1)?.[1].type === "image";
    let depth = 0;

    const marker = (code: Code, after: State): State => {
      effects.enter("mediaLabelMarker");
      effects.consume(code);
      effects.exit("mediaLabelMarker");
      return after;
    };
    const close = (code: Code): State => {
      const after = marker(code, ok);
      effects.exit("mediaLabel");
      return after;
    };
    const first: State = (code) => {
      if (code === CLOSE) return close(code);
      effects.enter("mediaLabelText");
      return inside(code);
    };
    const inside: State = (code) => {
      if (isEnd(code)) return nok(code);
      if (code === CLOSE && depth === 0) {
        effects.exit("mediaLabelText");
        return close(code);
      }
      if (code === OPEN) depth += 1;
      if (code === CLOSE) depth -= 1;
      effects.consume(code);
      return code === BACKSLASH ? escaped : inside;
    };
    const escaped: State = (code) => {
      if (code !== OPEN && code !== CLOSE && code !== BACKSLASH) return inside(code);
      effects.consume(code);
      return inside;
    };
    return (code) => {
      if (!afterImage) return nok(code);
      effects.enter("mediaLabel");
      return marker(code, first);
    };
  },
};

const syntax: MicromarkExtension = { text: { [OPEN]: mediaLabel } };

const fromMarkdown: FromMarkdownExtension = {
  exit: {
    mediaLabelText(token) {
      const label = decodeString(this.sliceSerialize(token)).trim();
      const parent = this.stack.at(-1);
      const image = parent && "children" in parent ? parent.children.at(-1) : undefined;
      if (!label || (image?.type !== "image" && image?.type !== "imageReference")) return;
      image.data = { ...image.data, hProperties: { dataMediaLabel: label } };
    },
  },
};

/**
 * 画像の記法に続けて書いたラベル `![説明](URL){ラベル}` を読む remark プラグイン
 *
 * ラベルは <img data-media-label> で持たせ、rehypeMediaLabel で表示用の要素にする。
 * `{ラベル}` がない・`{}` の中が空なら、ラベルのない通常の画像になる
 */
export function remarkMediaLabel(this: Processor) {
  const data = this.data();
  (data.micromarkExtensions ??= []).push(syntax);
  (data.fromMarkdownExtensions ??= []).push(fromMarkdown);
}

const LINE_BREAK: Element = { type: "element", tagName: "br", properties: {}, children: [] };

const wrapLabeled = (nodes: (ElementContent | RootContent)[], lineBreak: boolean): void => {
  nodes.forEach((node, index) => {
    if (node.type !== "element") return;
    const { dataMediaLabel: label, ...properties } = node.properties;
    if (node.tagName !== "img" || typeof label !== "string") {
      wrapLabeled(node.children, lineBreak);
      return;
    }
    const figure: Element = {
      type: "element",
      tagName: "span",
      properties: { dataMediaFigure: "", role: "figure", ariaLabel: label },
      children: [
        { ...node, properties },
        ...(lineBreak ? [LINE_BREAK] : []),
        {
          type: "element",
          tagName: "span",
          properties: { dataMediaCaption: "" },
          children: [{ type: "text", value: label }],
        },
      ],
    };
    nodes[index] = figure;
  });
};

/**
 * ラベル付きの画像を、画像とラベルのまとまり (<span role="figure">) にする rehype プラグイン
 *
 * NOTE: 画像は段落やリンクの中にも書けるため、<p> の中に置けない <figure> ではなく <span> を使う。
 *       rehype-sanitize の後、画像を <video>・拡大表示のボタンに置き換えるプラグインの前に置く
 *
 * @param options.lineBreak 画像とラベルの間に <br> を入れる (CSS のない RSS リーダーでも、ラベルを下に表示するため)
 */
export const rehypeMediaLabel =
  ({ lineBreak = false }: { lineBreak?: boolean } = {}) =>
  (tree: Root) => {
    wrapLabeled(tree.children, lineBreak);
  };
