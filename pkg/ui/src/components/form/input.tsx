import type { JSX } from "hono/jsx";
import { control } from "./form.css";

type InputProps = Omit<JSX.IntrinsicElements["input"], "class"> & { class?: string };
type TextareaProps = Omit<JSX.IntrinsicElements["textarea"], "class"> & { class?: string };

const join = (...classes: (string | undefined)[]) => classes.filter(Boolean).join(" ");

/** テキスト入力の部品 (ラベル等なし)。aria-invalid="true" でエラーの見た目になる */
export const Input = ({ class: className, type = "text", ...props }: InputProps) => (
  <input
    {...props}
    type={type}
    class={join(control({ kind: type === "file" ? "file" : "input" }), className)}
  />
);

/** テキストエリアの部品 (ラベル等なし)。aria-invalid="true" でエラーの見た目になる */
export const Textarea = ({ class: className, ...props }: TextareaProps) => (
  <textarea {...props} class={join(control({ kind: "textarea" }), className)} />
);
