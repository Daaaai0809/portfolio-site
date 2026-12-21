import * as styles from "../../../styles/technology-list.css";

/** 表示する使用技術 (island の props にもできるよう、シリアライズできる値だけにする) */
export type TechnologyItem = {
  id: string;
  name: string;
  /** アイコンの配信 URL (未設定ならデフォルトアイコン) */
  iconUrl: string;
};

export type TechnologyIconsProps = {
  technologies: readonly TechnologyItem[];
  /** 表示するアイコンの最大数。超えた分は +N で示す (既定: 6) */
  max?: number;
  className?: string;
};

/** 使用技術のアイコンの並び (一覧のカード用)。技術名は alt と title (ツールチップ) で示す */
export const TechnologyIcons = ({ technologies, max = 6, className }: TechnologyIconsProps) => {
  if (technologies.length === 0) return null;
  const shown = technologies.slice(0, max);
  const rest = technologies.length - shown.length;
  return (
    <ul className={[styles.list, className].filter(Boolean).join(" ")} aria-label="使用技術">
      {shown.map((technology) => (
        <li key={technology.id}>
          <img
            className={styles.icon}
            src={technology.iconUrl}
            alt={technology.name}
            title={technology.name}
            loading="lazy"
          />
        </li>
      ))}
      {rest > 0 ? (
        <li className={styles.more} aria-label={`ほか ${rest} 件`}>
          +{rest}
        </li>
      ) : null}
    </ul>
  );
};

export type TechnologyChipsProps = {
  technologies: readonly TechnologyItem[];
  /** 技術ごとのリンク先 (その技術で絞り込んだ一覧など) */
  hrefFor: (technology: TechnologyItem) => string;
  className?: string;
};

/** 使用技術のアイコンと技術名のチップの並び (詳細ページ用)。押すとその技術の一覧へ移る */
export const TechnologyChips = ({ technologies, hrefFor, className }: TechnologyChipsProps) => {
  if (technologies.length === 0) return null;
  return (
    <ul className={[styles.list, className].filter(Boolean).join(" ")} aria-label="使用技術">
      {technologies.map((technology) => (
        <li key={technology.id}>
          <a className={styles.chip} href={hrefFor(technology)}>
            <img className={styles.chipIcon} src={technology.iconUrl} alt="" loading="lazy" />
            {technology.name}
          </a>
        </li>
      ))}
    </ul>
  );
};
