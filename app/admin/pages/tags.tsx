import "@portfolio/ui/styles";
import { TagManager } from "../src/components/tag/tag-manager/tag-manager";
import * as styles from "../src/styles/tags.css";
import type { Props } from "./tags.server";

/** タグの管理 (一覧・作成・編集・削除) */
export default function TagsPage({ tags }: Props) {
  if (!tags.ok) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>タグ</h1>
        <p className={styles.error} role="alert">
          タグを取得できませんでした ({tags.error.message})。時間をおいて再読み込みしてください。
        </p>
      </div>
    );
  }
  return <TagManager initialTags={tags.data} />;
}
