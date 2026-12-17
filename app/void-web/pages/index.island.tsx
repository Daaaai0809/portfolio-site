import "@portfolio/ui/styles";
import * as s from "../src/styles/home.css";
import Counter from "./islands/_Counter" with { island: "load" };
import type { Props } from "./index.server";

export default function Home({ careers, objects }: Props) {
  return (
    <main>
      <h1 className={s.title}>Void PoC</h1>
      <Counter initial={1} />
      <section className={s.card}>
        <h2>careers ({careers.length})</h2>
        <ul>
          {careers.map((c) => (
            <li key={c.id}>
              {c.organization} ({c.startDate} - {c.endDate ?? "現在"})
            </li>
          ))}
        </ul>
        <h2>R2 objects ({objects.length})</h2>
        <ul>
          {objects.map((k) => (
            <li key={k}>{k}</li>
          ))}
        </ul>
      </section>
    </main>
  );
}
