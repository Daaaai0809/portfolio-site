import type { StorybookConfig } from "@storybook/html-vite";
import { vanillaExtractPlugin } from "@vanilla-extract/vite-plugin";
import { mergeConfig } from "vite";

// NOTE: admin 特有のコンポーネント (app/components) の Storybook。設定は pkg/ui の Storybook にならう
const config: StorybookConfig = {
  stories: ["../app/**/*.mdx", "../app/**/*.stories.@(ts|tsx)"],
  addons: ["@storybook/addon-docs", "@storybook/addon-a11y"],
  framework: {
    name: "@storybook/html-vite",
    options: {},
  },
  core: {
    disableTelemetry: true,
  },
  viteFinal: (config) =>
    mergeConfig(config, {
      plugins: [vanillaExtractPlugin()],
      // NOTE: story はブラウザ上で hono/jsx/dom の render で描画するため、JSX を hono/jsx/dom のランタイムに変換する
      oxc: {
        jsx: {
          runtime: "automatic",
          importSource: "hono/jsx/dom",
        },
      },
    }),
};

export default config;
