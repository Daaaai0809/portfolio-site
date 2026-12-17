import { defineConfig } from "vite";

// NOTE: Storybook 用の Vite の設定。app/web の vite.config.ts には HonoX・Workers のビルドのプラグインが入っており、
//       Storybook のビルドとぶつかるため使わない (必要な設定は main.ts の viteFinal で足す)
export default defineConfig({});
