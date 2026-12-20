import type { ComponentType, ReactNode } from "react";

/** ページ内の遷移に使うリンクの部品 (アプリでは Void の Link、Storybook では <a>) */
export type LinkComponent = ComponentType<{
  href: string;
  className?: string;
  "aria-label"?: string;
  "aria-current"?: "page";
  children: ReactNode;
}>;

/** 既定のリンク (<a>。ページ全体を読み込み直す) */
export const PlainLink: LinkComponent = (props) => <a {...props} />;
