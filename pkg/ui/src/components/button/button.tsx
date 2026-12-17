import type { Child, JSX } from "hono/jsx";
import { button, label, spinner, type ButtonVariants } from "./button.css";

type CommonProps = ButtonVariants & {
  children?: Child;
  /** 処理中。クリックできなくなり、スピナーを表示する (aria-busy) */
  loading?: boolean;
  /** 押せない状態にする。<a> のときは href を外し、aria-disabled を付ける */
  disabled?: boolean;
  class?: string;
};

type ButtonElementProps = CommonProps &
  Omit<JSX.IntrinsicElements["button"], keyof CommonProps | "href"> & { href?: undefined };

type AnchorElementProps = CommonProps &
  Omit<JSX.IntrinsicElements["a"], keyof CommonProps> & { href: string };

export type ButtonProps = ButtonElementProps | AnchorElementProps;

const Content = ({ loading, children }: { loading?: boolean; children?: Child }) => (
  <>
    <span class={label}>{children}</span>
    {loading ? <span class={spinner} aria-hidden="true" /> : null}
  </>
);

/**
 * ボタン
 *
 * - variant: primary (既定) / secondary / ghost / danger
 * - size: sm / md (既定) / lg
 * - href を渡すと <a> として描画し、同じ見た目にする (ページ遷移はリンク、操作はボタンと使い分ける)
 * - loading: aria-busy を付け、スピナーを表示する。<button> では押せなくする
 * - disabled: <button> は disabled、<a> は href と onClick を外して aria-disabled を付け、フォーカスできなくする
 */
export const Button = (props: ButtonProps) => {
  const { variant, size, loading, disabled, children, class: className, ...rest } = props;
  const classes = [button({ variant, size }), className].filter(Boolean).join(" ");

  if (rest.href !== undefined) {
    const { href, onClick, ...anchorRest } = rest as Omit<AnchorElementProps, keyof CommonProps>;
    const inactive = disabled || loading;
    return (
      <a
        {...anchorRest}
        // NOTE: href を外してもクリックは発生するため、無効・loading 中はクリックのハンドラーも外す
        onClick={inactive ? undefined : onClick}
        class={classes}
        href={inactive ? undefined : href}
        role={inactive ? "link" : anchorRest.role}
        aria-disabled={disabled ? "true" : undefined}
        aria-busy={loading ? "true" : undefined}
        tabindex={inactive ? -1 : anchorRest.tabindex}
      >
        <Content loading={loading}>{children}</Content>
      </a>
    );
  }

  const buttonRest = rest as Omit<ButtonElementProps, keyof CommonProps>;
  return (
    <button
      type="button"
      {...buttonRest}
      class={classes}
      disabled={disabled || loading}
      aria-busy={loading ? "true" : undefined}
    >
      <Content loading={loading}>{children}</Content>
    </button>
  );
};
