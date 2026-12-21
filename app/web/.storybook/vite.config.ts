import { defineConfig } from "vite";

// NOTE: Storybook 用の Vite の設定。web の vite.config.ts は Void のプラグイン (Worker の dev サーバー・D1 / R2 の binding・
//       AdminService の export) を含み、Storybook で読むと Worker まで起動してしまうため読ませない。
//       必要なプラグイン (vanilla-extract) は main.ts の viteFinal で足す
export default defineConfig({});
