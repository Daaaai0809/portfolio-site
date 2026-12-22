import type { Element, ElementContent, Root, RootContent } from "hast";
import type { Image } from "mdast";
import type { CompileContext, Extension as FromMarkdownExtension } from "mdast-util-from-markdown";
import { decodeString } from "micromark-util-decode-string";
import type {
  Code,
  Construct,
  Effects,
  Extension as MicromarkExtension,
  State,
  Token,
} from "micromark-util-types";
import type { Processor } from "unified";

declare module "micromark-util-types" {
  interface TokenTypeMap {
    labeledMedia: "labeledMedia";
    labeledMediaMarker: "labeledMediaMarker";
    labeledMediaLabel: "labeledMediaLabel";
    labeledMediaUrl: "labeledMediaUrl";
    labeledMediaAlt: "labeledMediaAlt";
  }
}

const code = (character: string): number => character.charCodeAt(0);

const EXCLAMATION = code("!");
const BACKSLASH = code("\\");
const SPACE = code(" ");

// NOTE: micromark は改行を -5〜-3、タブを -2・-1 で表す
const isEnd = (value: Code): boolean => value === null || value < -2;
const isSpace = (value: Code): boolean => value === -2 || value === -1 || value === SPACE;

type Section = {
  type: "labeledMediaLabel" | "labeledMediaUrl" | "labeledMediaAlt";
  open: number;
  close: number;
};

const LABEL: Section = { type: "labeledMediaLabel", open: code("{"), close: code("}") };
const URL_SECTION: Section = { type: "labeledMediaUrl", open: code("("), close: code(")") };
const ALT: Section = { type: "labeledMediaAlt", open: code("["), close: code("]") };

/**
 * 括弧で囲んだ 1 区間を読む。中の括弧は、対になっているか `\` でエスケープしていれば使える
 * 改行は使えない。URL は空と空白も使えない
 */
const section = (
  effects: Effects,
  nok: State,
  { type, open, close }: Section,
  next: State,
): State => {
  const isUrl = type === "labeledMediaUrl";
  let depth = 0;

  const marker = (value: Code, after: State): State => {
    effects.enter("labeledMediaMarker");
    effects.consume(value);
    effects.exit("labeledMediaMarker");
    return after;
  };
  const start: State = (value) => (value === open ? marker(value, first) : nok(value));
  const first: State = (value) => {
    if (value === close) return isUrl ? nok(value) : marker(value, next);
    effects.enter(type);
    return inside(value);
  };
  const inside: State = (value) => {
    if (isEnd(value) || (isUrl && isSpace(value))) return nok(value);
    if (value === close && depth === 0) {
      effects.exit(type);
      return marker(value, next);
    }
    if (value === open) depth += 1;
    if (value === close) depth -= 1;
    effects.consume(value);
    return value === BACKSLASH ? escaped : inside;
  };
  const escaped: State = (value) => {
    if (value !== open && value !== close && value !== BACKSLASH) return inside(value);
    effects.consume(value);
    return inside;
  };
  return start;
};

const altConstruct: Construct = {
  partial: true,
  tokenize: (effects, ok, nok) => section(effects, nok, ALT, ok),
};

const labeledMedia: Construct = {
  name: "labeledMedia",
  tokenize: (effects, ok, nok) => {
    const done: State = (value) => {
      effects.exit("labeledMedia");
      return ok(value);
    };
    // NOTE: [説明] は省略できる
    const url = section(effects, nok, URL_SECTION, effects.attempt(altConstruct, done, done));
    const label = section(effects, nok, LABEL, url);
    return (value) => {
      effects.enter("labeledMedia");
      effects.enter("labeledMediaMarker");
      effects.consume(value);
      effects.exit("labeledMediaMarker");
      return label;
    };
  },
};

const syntax: MicromarkExtension = { text: { [EXCLAMATION]: labeledMedia } };

const update = (context: CompileContext, change: (image: Image) => void): void => {
  const node = context.stack.at(-1);
  if (node?.type === "image") change(node);
};

const fromMarkdown: FromMarkdownExtension = {
  enter: {
    labeledMedia(token: Token) {
      this.enter({ type: "image", url: "", title: null, alt: "" }, token);
    },
  },
  exit: {
    labeledMediaLabel(token) {
      const label = decodeString(this.sliceSerialize(token)).trim();
      if (!label) return;
      update(this, (image) => {
        image.data = { hProperties: { dataMediaLabel: label } };
      });
    },
    labeledMediaUrl(token) {
      const url = decodeString(this.sliceSerialize(token));
      update(this, (image) => {
        image.url = url;
      });
    },
    labeledMediaAlt(token) {
      const alt = decodeString(this.sliceSerialize(token));
      update(this, (image) => {
        image.alt = alt;
      });
    },
    labeledMedia(token) {
      this.exit(token);
    },
  },
};

/**
 * ラベル付きの画像・動画の記法 `!{ラベル}(URL)[説明]` を画像として読む remark プラグイン
 *
 * ラベルは <img data-media-label> で持たせ、rehypeMediaLabel で表示用の要素にする。説明 (alt) は省略できる。
 * ラベルが空なら、`![説明](URL)` と同じ画像になる
 */
export function remarkLabeledMedia(this: Processor) {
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
