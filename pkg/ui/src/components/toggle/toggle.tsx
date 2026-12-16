import type { Child, JSX } from "hono/jsx";
import { useId } from "hono/jsx";
import * as styles from "./toggle.css";

export type ToggleProps = Omit<
  JSX.IntrinsicElements["input"],
  "type" | "role" | "class" | "size" | "children"
> & {
  /** フォームの name。チェックしたときだけ value (既定: "on") が送信される */
  name?: string;
  /** 省略時は name。どちらもないときは自動で付ける (補足テキストとの関連付けに使う) */
  id?: string;
  label: Child;
  /** ON のときに表示する状態の文字 (例: 公開) */
  onLabel?: Child;
  /** OFF のときに表示する状態の文字 (例: 下書き) */
  offLabel?: Child;
  /** スイッチの下に出す補足テキスト (aria-describedby) */
  description?: Child;
  size?: "sm" | "md";
  /** ラベルをスイッチの右 (end、既定) と左 (start) のどちらに置くか */
  labelPosition?: "start" | "end";
  class?: string;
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
  class: className,
  ...rest
}: ToggleProps) => {
  // NOTE: name も id もないとき (フォームで送信しないトグル) も補足テキストを関連付けられるよう、id を自動で付ける。
  //       aria-describedby と補足テキストの id は同じ描画の同じ値から作るため、SSR とクライアントで値が違っても関連付けは崩れない
  const fallbackId = useId();
  const controlId = id ?? name ?? fallbackId;
  const descriptionId = description ? `${controlId}-description` : undefined;
  const hasState = onLabel !== undefined || offLabel !== undefined;

  return (
    <div class={[styles.field, className].filter(Boolean).join(" ")}>
      <label class={styles.root({ labelPosition })}>
        <input
          {...rest}
          type="checkbox"
          role="switch"
          id={controlId}
          name={name}
          class={styles.control({ size })}
          aria-describedby={descriptionId}
        />
        <span class={styles.text}>
          <span class={styles.label}>{label}</span>
          {hasState ? (
            <span aria-hidden="true">
              <span class={styles.stateOn}>{onLabel}</span>
              <span class={styles.stateOff}>{offLabel}</span>
            </span>
          ) : null}
        </span>
      </label>
      {description ? (
        <p class={styles.description} id={descriptionId}>
          {description}
        </p>
      ) : null}
    </div>
  );
};
