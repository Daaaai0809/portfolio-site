import type { StorybookConfig } from "@storybook/html-vite";
import { vanillaExtractPlugin } from "@vanilla-extract/vite-plugin";
import { mergeConfig } from "vite";

/**
 * web 固有のコンポーネント (app/components/) の Storybook
 *
 * NOTE: 設定は pkg/ui の Storybook に合わせている (html-vite + vanilla-extract + hono/jsx/dom)
 */
const config: StorybookConfig = {
  stories: ["../app/**/*.mdx", "../app/**/*.stories.@(ts|tsx)"],
  addons: ["@storybook/addon-docs", "@storybook/addon-a11y"],
  // NOTE: アプリと同じパス (例: /images/profile.jpg) で静的なファイルを読めるようにする
  staticDirs: ["../public"],
  framework: {
    name: "@storybook/html-vite",
    options: {
      builder: {
        // NOTE: app/web の vite.config.ts (HonoX・Workers のビルド) を読み込まないよう、Storybook 用の空の設定を使う
        viteConfigPath: ".storybook/vite.config.ts",
      },
    },
  },
  core: {
    disableTelemetry: true,
  },
  viteFinal: (config) =>
    mergeConfig(config, {
      plugins: [vanillaExtractPlugin()],
      // NOTE: story はブラウザ上で hono/jsx/dom の render で描画するため、JSX を hono/jsx/dom のランタイムに変換する
      //       (コンポーネントは SSR では hono/jsx、island では hono/jsx/dom として動く想定)
      oxc: {
        jsx: {
          runtime: "automatic",
          importSource: "hono/jsx/dom",
        },
      },
    }),
};

export default config;
