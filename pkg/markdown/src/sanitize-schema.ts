import { defaultSchema } from "rehype-sanitize";
import type { Options } from "rehype-sanitize";

// NOTE: GitHub 相当の defaultSchema に、後段の rehype-katex / rehype-highlight が対象を判別するための class と、
//       ラベル付きの画像のラベル (media-label.ts。文字として表示するだけなので、本文の HTML に書かれても害はない) を足す
export const sanitizeSchema: Options = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    img: [...(defaultSchema.attributes?.img ?? []), "dataMediaLabel"],
    code: [["className", /^language-./, "math-inline", "math-display"]],
  },
};
