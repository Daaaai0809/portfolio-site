import type { ComponentProps, ReactNode } from "react";
import { errorsFor, Field, fieldControlProps, type FieldErrorsProp } from "./field";
import { control } from "./form.css";
import * as styles from "./select.css";

export type SelectOption = {
  value: string;
  label: ReactNode;
  disabled?: boolean;
};

export type SelectProps = Omit<ComponentProps<"select">, "className" | "size" | "children"> & {
  /** 選択肢。children に <option> を書いてもよい */
  options?: readonly SelectOption[];
  /** 未選択のときに表示する文字 (例: 選択してください)。value="" の選べない選択肢として先頭に置く */
  placeholder?: string;
  /** sm: ツールバー等に置く小さいサイズ */
  size?: "sm" | "md";
  /** 親の幅いっぱいに広げる (既定: true)。false なら内容に合わせる */
  fullWidth?: boolean;
  children?: ReactNode;
  className?: string;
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
  className,
  value,
  defaultValue,
  ...rest
}: SelectProps) => {
  // NOTE: React では <option selected> ではなく <select> の value / defaultValue で選択する。
  //       値が指定されていないときは placeholder (value="") を選んだ状態にする
  const initial = defaultValue ?? (placeholder !== undefined ? "" : undefined);
  return (
    <span className={styles.wrapper({ fullWidth })}>
      <select
        {...rest}
        value={value}
        defaultValue={value === undefined ? initial : undefined}
        className={[control({ kind: "input" }), styles.select({ size }), className]
          .filter(Boolean)
          .join(" ")}
      >
        {placeholder !== undefined ? (
          <option value="" disabled>
            {placeholder}
          </option>
        ) : null}
        {options?.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
        {children}
      </select>
      <svg className={styles.chevron} viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path
          d="M4 6l4 4 4-4"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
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
  label: ReactNode;
  required?: boolean;
  description?: ReactNode;
  errors?: FieldErrorsProp;
  /** セレクトボックス (Select) に付けるクラス */
  selectClassName?: string;
};

/** セレクトボックスのフィールド (ラベル・必須表示・補足・エラー付き) */
export const SelectField = ({
  name,
  id,
  label,
  required,
  description,
  errors,
  className,
  selectClassName,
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
      className={className}
    >
      <Select
        {...rest}
        {...fieldControlProps({ id: fieldId, description, errors: messages, required })}
        name={name}
        className={selectClassName}
      />
    </Field>
  );
};
