import { createRoute } from "honox/factory";
import { callWeb } from "../lib/web-client";
import * as styles from "../styles/home.css";

export default createRoute(async (c) => {
  const health = await callWeb(c.env, (web) => web.ping());
  return c.render(
    <div class={styles.container}>
      <title>Admin</title>
      <h1 class={styles.title}>Admin</h1>
      <section class={styles.section}>
        <h2 class={styles.sectionTitle}>web (AdminService) との疎通</h2>
        {health.ok ? (
          <p>
            {health.data.message} (D1: {health.data.db ? "OK" : "NG"}, {health.data.at})
          </p>
        ) : (
          <p class={styles.error}>
            {health.error.code}: {health.error.message}
          </p>
        )}
      </section>
    </div>,
  );
});
