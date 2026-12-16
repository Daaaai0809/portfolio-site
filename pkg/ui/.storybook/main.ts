import type { StorybookConfig } from "@storybook/html-vite";
import tailwindcss from "@tailwindcss/vite";
import { vanillaExtractPlugin } from "@vanilla-extract/vite-plugin";
import { mergeConfig } from "vite";

const config: StorybookConfig = {
  stories: ["../src/**/*.mdx", "../src/**/*.stories.@(ts|tsx)"],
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
      plugins: [tailwindcss(), vanillaExtractPlugin()],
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
