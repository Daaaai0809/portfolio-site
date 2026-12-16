import type { Preview } from "@storybook/html-vite";
import "./storybook.css";

const preview: Preview = {
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
      },
    },
    a11y: {
      // NOTE: a11y の違反をテストの失敗として扱う
      test: "error",
    },
  },
};

export default preview;
