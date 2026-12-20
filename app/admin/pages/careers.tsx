import "@portfolio/ui/styles";
import { CareerManager } from "../src/components/career/career-manager/career-manager";
import * as styles from "../src/styles/careers.css";
import type { Props } from "./careers.server";

/** 経歴の管理 (一覧・並べ替え・作成・編集・削除) */
export default function CareersPage({ careers }: Props) {
  if (!careers.ok) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>経歴</h1>
        <p className={styles.error} role="alert">
          経歴を取得できませんでした ({careers.error.message})。時間をおいて再読み込みしてください。
        </p>
      </div>
    );
  }
  return <CareerManager initialCareers={careers.data} />;
}
