import { createRoute } from "honox/factory";
import { careerController } from "../../di/container";
import CareerManager from "../../islands/career-manager";
import * as styles from "../../styles/careers.css";

export default createRoute(async (c) => {
  const careers = await careerController(c.env).list();
  return c.render(
    <>
      <title>経歴 | Portfolio Admin</title>
      {careers.ok ? (
        <CareerManager careers={careers.data} />
      ) : (
        <div class={styles.page}>
          <h1 class={styles.title}>経歴</h1>
          <p class={styles.error} role="alert">
            経歴を取得できませんでした ({careers.error.message}
            )。時間をおいて再読み込みしてください。
          </p>
        </div>
      )}
    </>,
  );
});
