import { createRoute } from "honox/factory";
import Counter from "../islands/counter";
import * as styles from "../styles/home.css";

export default createRoute((c) => {
  const name = c.req.query("name") ?? "Hono";
  return c.render(
    <div class={styles.container}>
      <title>{name}</title>
      <h1 class={styles.title}>Hello, {name}!</h1>
      <Counter />
    </div>,
  );
});
