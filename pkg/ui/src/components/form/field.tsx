import type { FieldErrors } from "@portfolio/schema";
import type { ReactNode } from "react";
import * as styles from "./form.css";

/** フィールドのエラー。pkg/schema の FieldErrors (name で引く) か、メッセージの配列をそのまま渡せる */
export type FieldErrorsProp = FieldErrors | readonly string[] | undefined;

/** errors から name のメッセージを取り出す */
export const errorsFor = (errors: FieldErrorsProp, name: string | undefined): readonly string[] => {
  if (!errors) return [];
  if (Array.isArray(errors)) return errors;
  if (name === undefined) return [];
  // NOTE: `constructor` 等のキーで継承プロパティを参照しないよう own プロパティだけを見る
  return Object.hasOwn(errors, name) ? ((errors as FieldErrors)[name] ?? []) : [];
};

/** 入力欄に付ける id と aria 属性 (ラベル・補足・エラーとの関連付け) */
export const fieldControlProps = ({
  id,
  description,
  errors,
  required,
}: {
  id: string;
  description?: ReactNode;
  errors: readonly string[];
  required?: boolean;
}) => {
  const describedBy = [
    description ? `${id}-description` : undefined,
    errors.length > 0 ? `${id}-error` : undefined,
  ].filter(Boolean);
  return {
    id,
    required,
    "aria-required": required ? ("true" as const) : undefined,
    "aria-invalid": errors.length > 0 ? ("true" as const) : undefined,
    "aria-describedby": describedBy.length > 0 ? describedBy.join(" ") : undefined,
  };
};

export type FieldProps = {
  /** 入力欄の id。ラベル・補足・エラーの id はこれを元に決める */
  id: string;
  label: ReactNode;
  /** 必須表示 (「必須」のバッジ) を出す。入力欄の required は fieldControlProps で付ける */
  required?: boolean;
  /** 入力欄の下に出す補足テキスト */
  description?: ReactNode;
  errors?: readonly string[];
  children: ReactNode;
  className?: string;
};

/**
 * フォームのフィールド (ラベル・必須表示・補足・エラー) の枠
 *
 * 入力欄には fieldControlProps で id と aria 属性を付ける。TextField などはこれを組み合わせたもの
 */
export const Field = ({
  id,
  label,
  required,
  description,
  errors = [],
  children,
  className,
}: FieldProps) => (
  <div className={[styles.field, className].filter(Boolean).join(" ")}>
    <div className={styles.labelRow}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      {/* NOTE: 入力欄の required / aria-required で必須は読み上げられるため、バッジは読み上げない */}
      {required ? (
        <span className={styles.requiredBadge} aria-hidden="true">
          必須
        </span>
      ) : null}
    </div>
    {children}
    {description ? (
      <p className={styles.description} id={`${id}-description`}>
        {description}
      </p>
    ) : null}
    {errors.length > 0 ? (
      <ul className={styles.errorList} id={`${id}-error`}>
        {errors.map((message) => (
          <li key={message}>{message}</li>
        ))}
      </ul>
    ) : null}
  </div>
);
