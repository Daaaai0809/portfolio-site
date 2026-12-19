import type { ComponentProps } from "react";
import { control } from "./form.css";

type InputProps = ComponentProps<"input">;
type TextareaProps = ComponentProps<"textarea">;

const join = (...classes: (string | undefined)[]) => classes.filter(Boolean).join(" ");

/** テキスト入力の部品 (ラベル等なし)。aria-invalid="true" でエラーの見た目になる */
export const Input = ({ className, type = "text", ...props }: InputProps) => (
  <input
    {...props}
    type={type}
    className={join(control({ kind: type === "file" ? "file" : "input" }), className)}
  />
);

/** テキストエリアの部品 (ラベル等なし)。aria-invalid="true" でエラーの見た目になる */
export const Textarea = ({ className, ...props }: TextareaProps) => (
  <textarea {...props} className={join(control({ kind: "textarea" }), className)} />
);
