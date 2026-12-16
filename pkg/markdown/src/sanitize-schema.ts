import { defaultSchema } from "rehype-sanitize";
import type { Options } from "rehype-sanitize";

// NOTE: GitHub 相当の defaultSchema に、後段の rehype-katex / rehype-highlight が対象を判別するための class だけを足す
export const sanitizeSchema: Options = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    code: [["className", /^language-./, "math-inline", "math-display"]],
  },
};
