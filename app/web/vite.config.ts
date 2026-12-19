import { exportFromWorkerEntry, voidApp } from "@portfolio/void-config/vite";
import { vanillaExtractPlugin } from "@vanilla-extract/vite-plugin";
import { voidReact } from "@void/react/plugin";
import { voidPlugin } from "void";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    voidApp(),
    // NOTE: admin が Service Binding で呼ぶ WorkerEntrypoint を Worker のエントリから export する
    exportFromWorkerEntry([{ from: "/src/rpc/admin-service.ts", names: ["AdminService"] }]),
    voidPlugin(),
    voidReact(),
    vanillaExtractPlugin({ identifiers: "short" }),
  ],
});
