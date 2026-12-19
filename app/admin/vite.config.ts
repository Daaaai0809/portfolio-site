import { voidApp } from "@portfolio/void-config/vite";
import { vanillaExtractPlugin } from "@vanilla-extract/vite-plugin";
import { voidReact } from "@void/react/plugin";
import { voidPlugin } from "void";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [voidApp(), voidPlugin(), voidReact(), vanillaExtractPlugin({ identifiers: "short" })],
});
