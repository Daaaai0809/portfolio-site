import type { ReactNode } from "react";
import * as styles from "../../../styles/feed-link.css";

export type FeedLinkProps = {
  /** フィードのパス */
  href: string;
  /** リンクの名前 (読み上げとツールチップに使う)。RSS へのリンクだと分かる文にする */
  label: string;
};

const FeedIcon = () => (
  <svg
    className={styles.icon}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="M5 11a8 8 0 0 1 8 8M5 4a15 15 0 0 1 15 15" />
    <circle cx="6" cy="18" r="2" fill="currentColor" stroke="none" />
  </svg>
);

/** RSS のフィードへのアイコンリンク */
export const FeedLink = ({ href, label }: FeedLinkProps) => (
  <a
    className={styles.link}
    href={href}
    type="application/rss+xml"
    aria-label={label}
    title={label}
  >
    <FeedIcon />
  </a>
);

const GET_FEEDS_TEXT = "Get Feeds";

/**
 * RSS のフィードへの、アイコンと「Get Feeds」の文字のリンク (アイコンと文字のどちらも押せる)
 * 一覧のページで、ページ送りとは別の要素としてその下の右端に置く
 */
export const GetFeedsLink = ({ href, label }: FeedLinkProps) => (
  // NOTE: 音声操作で見えている文字を読んで選べるよう、読み上げの名前にも「Get Feeds」を含める
  <a
    className={styles.textLink}
    href={href}
    type="application/rss+xml"
    aria-label={`${GET_FEEDS_TEXT}: ${label}`}
    title={label}
  >
    <FeedIcon />
    {GET_FEEDS_TEXT}
  </a>
);

/** 詳細の上の行 (左端に一覧へ戻るリンク、右端にフィードへのリンク) */
export const FeedBackRow = ({ children, ...feed }: FeedLinkProps & { children: ReactNode }) => (
  <div className={styles.backRow}>
    {children}
    <FeedLink {...feed} />
  </div>
);
