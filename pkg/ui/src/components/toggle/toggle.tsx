import type { ComponentProps, ReactNode } from "react";
import { useId } from "react";
import * as styles from "./toggle.css";

export type ToggleProps = Omit<
  ComponentProps<"input">,
  "type" | "role" | "className" | "size" | "children"
> & {
  /** フォームの name。チェックしたときだけ value (既定: "on") が送信される */
  name?: string;
  /** 省略時は name。どちらもないときは自動で付ける (補足テキストとの関連付けに使う) */
  id?: string;
  label: ReactNode;
  /** ON のときに表示する状態の文字 (例: 公開) */
  onLabel?: ReactNode;
  /** OFF のときに表示する状態の文字 (例: 下書き) */
  offLabel?: ReactNode;
  /** スイッチの下に出す補足テキスト (aria-describedby) */
  description?: ReactNode;
  size?: "sm" | "md";
  /** ラベルをスイッチの右 (end、既定) と左 (start) のどちらに置くか */
  labelPosition?: "start" | "end";
  className?: string;
};

/**
 * トグル (ON / OFF のスイッチ)
 *
 * - <input type="checkbox" role="switch"> の見た目を置き換えたもの。JS なしで動き、そのままフォームで送信できる
 * - クリック・Space キーで切り替わる。ラベルのクリックでも切り替わる
 * - 状態の文字 (onLabel / offLabel) は見た目のためのもの。読み上げでは role="switch" の ON / OFF で状態が伝わる
 */
export const Toggle = ({
  name,
  id,
  label,
  onLabel,
  offLabel,
  description,
  size,
  labelPosition,
  className,
  ...rest
}: ToggleProps) => {
  // NOTE: name も id もないとき (フォームで送信しないトグル) も補足テキストを関連付けられるよう、id を自動で付ける。
  //       aria-describedby と補足テキストの id は同じ描画の同じ値から作るため、SSR とクライアントで値が違っても関連付けは崩れない
  const fallbackId = useId();
  const controlId = id ?? name ?? fallbackId;
  const descriptionId = description ? `${controlId}-description` : undefined;
  const hasState = onLabel !== undefined || offLabel !== undefined;

  return (
    <div className={[styles.field, className].filter(Boolean).join(" ")}>
      <label className={styles.root({ labelPosition })}>
        <input
          {...rest}
          type="checkbox"
          role="switch"
          id={controlId}
          name={name}
          className={styles.control({ size })}
          aria-describedby={descriptionId}
        />
        <span className={styles.text}>
          <span className={styles.label}>{label}</span>
          {hasState ? (
            <span aria-hidden="true">
              <span className={styles.stateOn}>{onLabel}</span>
              <span className={styles.stateOff}>{offLabel}</span>
            </span>
          ) : null}
        </span>
      </label>
      {description ? (
        <p className={styles.description} id={descriptionId}>
          {description}
        </p>
      ) : null}
    </div>
  );
};
