import type { Child, JSX } from "hono/jsx";
import { errorsFor, Field, fieldControlProps, type FieldErrorsProp } from "./field";
import { Input, Textarea } from "./input";

type FieldOwnProps = {
  /** フォームの name。errors に FieldErrors を渡したときは、このキーのメッセージを表示する */
  name: string;
  /** 省略時は name */
  id?: string;
  label: Child;
  required?: boolean;
  description?: Child;
  errors?: FieldErrorsProp;
  /** フィールド全体 (Field) に付けるクラス */
  class?: string;
};

type Controlled<E extends keyof JSX.IntrinsicElements, K extends string = never> = FieldOwnProps &
  Omit<JSX.IntrinsicElements[E], keyof FieldOwnProps | "aria-describedby" | "aria-invalid" | K>;

/** props をフィールド (Field) 用と入力欄用に分け、入力欄に name・id・aria 属性を付ける */
const splitFieldProps = <P extends FieldOwnProps>(props: P) => {
  const { name, id, label, required, description, errors, class: className, ...rest } = props;
  const fieldId = id ?? name;
  const messages = errorsFor(errors, name);
  return {
    field: { id: fieldId, label, required, description, errors: messages, class: className },
    control: {
      ...rest,
      name,
      ...fieldControlProps({ id: fieldId, description, errors: messages, required }),
    },
  };
};

export type TextFieldProps = Controlled<"input"> & {
  type?: "text" | "email" | "url" | "password" | "search" | "tel" | "number";
};

/** テキスト入力のフィールド (ラベル・必須表示・補足・エラー付き) */
export const TextField = (props: TextFieldProps) => {
  const { field, control } = splitFieldProps(props);
  return (
    <Field {...field}>
      <Input {...control} />
    </Field>
  );
};

export type TextareaFieldProps = Controlled<"textarea">;

/** テキストエリアのフィールド (ラベル・必須表示・補足・エラー付き) */
export const TextareaField = (props: TextareaFieldProps) => {
  const { field, control } = splitFieldProps(props);
  return (
    <Field {...field}>
      <Textarea {...control} />
    </Field>
  );
};

export type DateFieldProps = Controlled<"input", "type">;

/** 日付入力のフィールド。値は pkg/schema の dateSchema と同じ `YYYY-MM-DD` 形式 */
export const DateField = (props: DateFieldProps) => {
  const { field, control } = splitFieldProps(props);
  return (
    <Field {...field}>
      <Input {...control} type="date" />
    </Field>
  );
};

export { splitFieldProps, type FieldOwnProps };
