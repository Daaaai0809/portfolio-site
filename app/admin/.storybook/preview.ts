import type { Preview } from "@storybook/html-vite";
// NOTE: アプリと同じく、pkg/ui のスタイルと admin の *.css.ts をまとめて読み込む
import "../app/style";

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
  globalTypes: {
    theme: {
      description: "テーマ (ライト / ダーク)",
      toolbar: {
        title: "Theme",
        icon: "mirror",
        items: [
          { value: "system", title: "OS の設定に従う" },
          { value: "light", title: "ライト", icon: "sun" },
          { value: "dark", title: "ダーク", icon: "moon" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    theme: "system",
  },
  decorators: [
    // NOTE: アプリと同じく <html> の data-theme でテーマを切り替える (system のときは付けず、OS の設定に従う)
    (story, context) => {
      const theme = context.globals.theme;
      if (theme === "light" || theme === "dark") {
        document.documentElement.dataset.theme = theme;
      } else {
        delete document.documentElement.dataset.theme;
      }
      return story();
    },
  ],
};

export default preview;
