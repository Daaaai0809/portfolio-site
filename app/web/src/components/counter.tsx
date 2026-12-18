import { useState } from "react";
import * as styles from "../styles/counter.css";

export default function Counter() {
  const [count, setCount] = useState(0);
  return (
    <div>
      <p className={styles.count}>{count}</p>
      <button type="button" className={styles.button} onClick={() => setCount((n) => n + 1)}>
        Increment
      </button>
    </div>
  );
}
