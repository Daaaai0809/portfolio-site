import "@portfolio/ui/styles";
import { ProfileOrgForm } from "../src/components/profile/profile-org-form/profile-org-form";
import * as styles from "../src/styles/home.css";
import type { Props } from "./index.server";

export default function Home({ health, profileOrg }: Props) {
  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Admin</h1>
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>web (AdminService) との疎通</h2>
        {health.ok ? (
          <p>
            {health.data.message} (D1: {health.data.db ? "OK" : "NG"}, {health.data.at})
          </p>
        ) : (
          <p className={styles.error}>
            {health.error.code}: {health.error.message}
          </p>
        )}
      </section>
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>プロフィール (About)</h2>
        {profileOrg.ok ? (
          <ProfileOrgForm initialProfileOrg={profileOrg.data} />
        ) : (
          <p className={styles.error} role="alert">
            所属を取得できませんでした ({profileOrg.error.message}
            )。時間をおいて再読み込みしてください。
          </p>
        )}
      </section>
    </div>
  );
}
