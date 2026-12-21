import "@portfolio/ui/styles";
import { TechnologyManager } from "../src/components/technology/technology-manager/technology-manager";
import * as styles from "../src/styles/technologies.css";
import type { Props } from "./technologies.server";

/** 使用技術の管理 (一覧・作成・編集・削除) */
export default function TechnologiesPage({ technologies }: Props) {
  if (!technologies.ok) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>使用技術</h1>
        <p className={styles.error} role="alert">
          使用技術を取得できませんでした ({technologies.error.message}
          )。時間をおいて再読み込みしてください。
        </p>
      </div>
    );
  }
  return <TechnologyManager initialTechnologies={technologies.data} />;
}
