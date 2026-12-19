import { describe, expect, test } from "bun:test";
import type { Plugin, ResolvedConfig, UserConfig } from "vite";
import { exportFromWorkerEntry, voidApp, VOID_WORKER_ENVIRONMENT } from "./vite";

// NOTE: Vite のフックは関数かオブジェクト ({ handler }) のどちらでも定義できるため、関数として取り出す
const hook = <T extends (...args: never[]) => unknown>(h: unknown): T =>
  (typeof h === "function" ? h : (h as { handler: T }).handler) as T;

describe("voidApp", () => {
  test("react を 1 つにまとめ、void_worker で事前バンドルする", () => {
    const config = hook<() => UserConfig>(voidApp().config)();
    expect(config.resolve?.dedupe).toEqual(["react", "react-dom"]);
    expect(config.environments?.[VOID_WORKER_ENVIRONMENT]?.optimizeDeps?.include).toContain(
      "react",
    );
  });
});

describe("exportFromWorkerEntry", () => {
  const setup = (root: string) => {
    const plugin: Plugin = exportFromWorkerEntry([
      { from: "/src/rpc/admin-service.ts", names: ["AdminService"] },
      { from: "/src/rpc/other.ts", names: ["A", "B"] },
    ]);
    hook<(c: ResolvedConfig) => void>(plugin.configResolved)({ root } as ResolvedConfig);
    return (code: string, id: string) =>
      hook<(code: string, id: string) => { code: string } | undefined>(plugin.transform).call(
        {} as never,
        code,
        id,
      );
  };

  test("生成されたエントリの末尾に export を追記する", () => {
    const transform = setup("/app/web");
    const result = transform("export default {};", "/app/web/.void/entry.ts");
    expect(result?.code).toBe(
      [
        "export default {};",
        'export { AdminService } from "/src/rpc/admin-service.ts";',
        'export { A, B } from "/src/rpc/other.ts";',
        "",
      ].join("\n"),
    );
  });

  test("クエリ付きの id でもエントリとみなす", () => {
    const transform = setup("/app/web");
    expect(transform("", "/app/web/.void/entry.ts?v=123")?.code).toContain("AdminService");
  });

  test("エントリ以外のファイルは変更しない", () => {
    const transform = setup("/app/web");
    expect(transform("", "/app/web/src/entry.ts")).toBeUndefined();
    expect(transform("", "/app/admin/.void/entry.ts")).toBeUndefined();
  });
});
