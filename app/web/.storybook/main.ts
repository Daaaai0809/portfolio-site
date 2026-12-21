import type { StorybookConfig } from "@storybook/react-vite";
import { vanillaExtractPlugin } from "@vanilla-extract/vite-plugin";
import { mergeConfig } from "vite";
import { fontLinksHtml } from "@portfolio/ui/fonts";

// NOTE: web 特有のコンポーネント (src/components) の Storybook。設定は pkg/ui・admin の Storybook にならう
const config: StorybookConfig = {
  stories: ["../src/**/*.mdx", "../src/**/*.stories.@(ts|tsx)"],
  addons: ["@storybook/addon-docs", "@storybook/addon-a11y"],
  framework: {
    name: "@storybook/react-vite",
    options: {
      builder: { viteConfigPath: ".storybook/vite.config.ts" },
    },
  },
  // NOTE: アプリと同じパスで public の画像 (デフォルトのアイコン /images/default-icon.svg など) を配信する
  staticDirs: ["../public"],
  // NOTE: アプリと同じく Web フォント (Noto Sans JP) を読み込む
  previewHead: (head) => `${head}\n${fontLinksHtml()}`,
  core: {
    disableTelemetry: true,
  },
  viteFinal: (config) =>
    mergeConfig(config, {
      plugins: [vanillaExtractPlugin()],
    }),
};

export default config;
