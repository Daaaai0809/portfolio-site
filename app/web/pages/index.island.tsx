import "@portfolio/ui/styles";
import Counter from "../src/components/counter" with { island: "load" };
import * as styles from "../src/styles/home.css";
import type { Props } from "./index.server";

export default function Home({ name }: Props) {
  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Hello, {name}!</h1>
      <Counter />
    </div>
  );
}
