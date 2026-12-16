import type { Child, JSX } from "hono/jsx";
import * as styles from "./card.css";

const join = (...classes: (string | undefined | false)[]) => classes.filter(Boolean).join(" ");

export type CardProps = {
  /** 外側の要素。一覧の 1 件なら article (既定)、それ以外は div / section など */
  as?: "article" | "section" | "div" | "li";
  /** 背景色: default (background) / surface */
  tone?: "default" | "surface";
  children?: Child;
  class?: string;
} & Omit<JSX.HTMLAttributes, "class" | "children">;

/**
 * カード (ブログ・Product・経歴の一覧などに使う枠)
 *
 * - 中身は CardMedia (画像) と CardBody (本文) で組み立てる
 * - カード全体をリンクにするときは、タイトルを CardLink で囲む (リンクはタイトルの 1 つだけになり、読み上げも簡潔になる)
 */
export const Card = ({
  as: Tag = "article",
  tone,
  children,
  class: className,
  ...rest
}: CardProps) => (
  <Tag {...rest} class={join(styles.card({ tone }), className)}>
    {children}
  </Tag>
);

export type CardBodyProps = {
  padding?: "sm" | "md" | "lg";
  children?: Child;
  class?: string;
};

/** カードの本文の領域 (余白付き) */
export const CardBody = ({ padding, children, class: className }: CardBodyProps) => (
  <div class={join(styles.body({ padding }), className)}>{children}</div>
);

export type CardMediaProps = Omit<JSX.IntrinsicElements["img"], "class"> & { class?: string };

/** カードの上部の画像 (16:9)。装飾目的なら alt="" にする */
export const CardMedia = ({ class: className, loading = "lazy", ...rest }: CardMediaProps) => (
  <img {...rest} loading={loading} class={join(styles.media, className)} />
);

export type CardTitleProps = {
  /** 見出しのレベル。ページの見出し構造に合わせる */
  level?: 2 | 3 | 4;
  children?: Child;
  class?: string;
};

/** カードのタイトル */
export const CardTitle = ({ level = 3, children, class: className }: CardTitleProps) => {
  const Tag = `h${level}` as const;
  return <Tag class={join(styles.title, className)}>{children}</Tag>;
};

export type CardTextProps = {
  /** この行数を超える分は "..." で省略する。"none" で省略しない (既定: 2) */
  lines?: 1 | 2 | 3 | "none";
  children?: Child;
  class?: string;
};

/** カードの説明文。既定で 2 行を超える分は "..." で省略する */
export const CardText = ({ lines, children, class: className }: CardTextProps) => (
  <p class={join(styles.text({ lines }), className)}>{children}</p>
);

export type CardLinkProps = Omit<JSX.IntrinsicElements["a"], "class"> & {
  href: string;
  class?: string;
};

/** カード全体をクリックできるリンク (タイトルを囲む)。hover・フォーカスはカードの枠で示す */
export const CardLink = ({ class: className, children, ...rest }: CardLinkProps) => (
  <a {...rest} data-card-link="" class={join(styles.link, className)}>
    {children}
  </a>
);
