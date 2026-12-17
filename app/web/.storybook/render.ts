import type { Child } from "hono/jsx";
import { render } from "hono/jsx/dom";

/**
 * Storybook (html-vite) の story で hono/jsx のコンポーネントを描画する (pkg/ui の renderJsx と同じ)
 *
 * html-vite の render は HTMLElement を返す必要があるため、コンテナを作って hono/jsx/dom で描画する。
 * useState などの hooks も動くため、island から使うコンポーネントの story にも使える
 */
export const renderJsx = (node: Child): HTMLElement => {
  const container = document.createElement("div");
  render(node, container);
  return container;
};
