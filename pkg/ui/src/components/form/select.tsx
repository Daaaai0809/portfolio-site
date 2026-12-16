import type { Child, JSX } from "hono/jsx";
import { errorsFor, Field, fieldControlProps, type FieldErrorsProp } from "./field";
import { control } from "./form.css";
import * as styles from "./select.css";

export type SelectOption = {
  value: string;
  label: Child;
  disabled?: boolean;
};

export type SelectProps = Omit<JSX.IntrinsicElements["select"], "class" | "size" | "children"> & {
  /** 選択肢。children に <option> を書いてもよい */
  options?: readonly SelectOption[];
  /** 未選択のときに表示する文字 (例: 選択してください)。value="" の選べない選択肢として先頭に置く */
  placeholder?: string;
  /** sm: ツールバー等に置く小さいサイズ */
  size?: "sm" | "md";
  /** 親の幅いっぱいに広げる (既定: true)。false なら内容に合わせる */
  fullWidth?: boolean;
  children?: Child;
  class?: string;
};

/**
 * セレクトボックスの部品 (ラベル等なし)
 *
 * ネイティブの <select> の見た目を入力欄に揃えたもの。開いたときの選択肢の一覧はブラウザ (OS) の標準のまま。
 * aria-invalid="true" でエラーの見た目になる
 */
export const Select = ({
  options,
  placeholder,
  size,
  fullWidth,
  children,
  class: className,
  value,
  ...rest
}: SelectProps) => {
  const hasValue = value !== undefined && value !== "";
  return (
    <span class={styles.wrapper({ fullWidth })}>
      <select
        {...rest}
        value={value}
        class={[control({ kind: "input" }), styles.select({ size }), className]
          .filter(Boolean)
          .join(" ")}
      >
        {placeholder !== undefined ? (
          <option value="" disabled selected={!hasValue}>
            {placeholder}
          </option>
        ) : null}
        {options?.map((option) => (
          <option value={option.value} disabled={option.disabled} selected={option.value === value}>
            {option.label}
          </option>
        ))}
        {children}
      </select>
      <svg class={styles.chevron} viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path
          d="M4 6l4 4 4-4"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </span>
  );
};

export type SelectFieldProps = Omit<SelectProps, "id" | "name"> & {
  /** フォームの name。errors に FieldErrors を渡したときは、このキーのメッセージを表示する */
  name: string;
  /** 省略時は name */
  id?: string;
  label: Child;
  required?: boolean;
  description?: Child;
  errors?: FieldErrorsProp;
  /** セレクトボックス (Select) に付けるクラス */
  selectClass?: string;
};

/** セレクトボックスのフィールド (ラベル・必須表示・補足・エラー付き) */
export const SelectField = ({
  name,
  id,
  label,
  required,
  description,
  errors,
  class: className,
  selectClass,
  ...rest
}: SelectFieldProps) => {
  const fieldId = id ?? name;
  const messages = errorsFor(errors, name);
  return (
    <Field
      id={fieldId}
      label={label}
      required={required}
      description={description}
      errors={messages}
      class={className}
    >
      <Select
        {...rest}
        {...fieldControlProps({ id: fieldId, description, errors: messages, required })}
        name={name}
        class={selectClass}
      />
    </Field>
  );
};
