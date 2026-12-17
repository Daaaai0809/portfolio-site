import { signal } from "hono/jsx/signal";
import * as styles from "../styles/counter.css";

export default function Counter() {
  const count = signal(0);
  return (
    <div>
      <p class={styles.count}>{count}</p>
      <button class={styles.button} onClick={() => count.value++}>
        Increment
      </button>
    </div>
  );
}
