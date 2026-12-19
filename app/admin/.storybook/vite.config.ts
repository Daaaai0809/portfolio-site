import { defineConfig } from "vite";

// NOTE: Storybook 用の Vite の設定。admin の vite.config.ts は Void のプラグイン (Worker の dev サーバー) を含み、
//       Storybook で読むと Worker まで起動して Access の設定がないエラーになるため読ませない。
//       必要なプラグイン (vanilla-extract) は main.ts の viteFinal で足す
export default defineConfig({});
