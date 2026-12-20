import { describe, expect, test } from "bun:test";
import { detectTargets, isIgnored } from "./deploy-targets";

describe("detectTargets", () => {
  test("app/web だけの変更は web のみ", () => {
    expect(detectTargets(["app/web/pages/index.tsx"])).toEqual({ web: true, admin: false });
  });

  test("app/admin だけの変更は admin のみ", () => {
    expect(detectTargets(["app/admin/pages/index.tsx"])).toEqual({ web: false, admin: true });
  });

  test("web の DB スキーマ・マイグレーションの変更は web のみ", () => {
    expect(detectTargets(["app/web/db/schema/careers.ts"])).toEqual({ web: true, admin: false });
    expect(detectTargets(["app/web/db/migrations/0000_create_careers.sql"])).toEqual({
      web: true,
      admin: false,
    });
  });

  test("web だけが依存するパッケージ (pkg/markdown) は web のみ", () => {
    expect(detectTargets(["pkg/markdown/src/markdown.tsx"])).toEqual({ web: true, admin: false });
  });

  test("両方が依存するパッケージは両方", () => {
    for (const file of [
      "pkg/ui/src/components/button/button.tsx",
      "pkg/schema/src/index.ts",
      "pkg/void-config/src/vite.ts",
    ]) {
      expect(detectTargets([file])).toEqual({ web: true, admin: true });
    }
  });

  test("依存関係・ワークフローの変更は両方", () => {
    for (const file of ["package.json", "bun.lock", ".github/workflows/deploy.yml"]) {
      expect(detectTargets([file])).toEqual({ web: true, admin: true });
    }
  });

  test("Storybook・テスト・ドキュメントだけの変更は deploy しない", () => {
    expect(
      detectTargets([
        "pkg/ui/src/components/button/Button.stories.tsx",
        "pkg/ui/.storybook/preview.ts",
        "app/web/src/lib/image-url.test.ts",
        "README.md",
        "pkg/ui/src/Introduction.mdx",
      ]),
    ).toEqual({ web: false, admin: false });
  });

  test("監視していないファイルは deploy しない", () => {
    expect(detectTargets(["CLAUDE.md", ".github/workflows/ci.yml", "docs/memo.txt"])).toEqual({
      web: false,
      admin: false,
    });
  });

  test("app/web から app/admin へ移したファイル (git diff --no-renames で両方のパスが出る) は両方", () => {
    expect(detectTargets(["app/admin/pages/a.server.ts", "app/web/pages/a.server.ts"])).toEqual({
      web: true,
      admin: true,
    });
  });

  test("パッケージ名の前方一致で別のディレクトリを拾わない", () => {
    expect(detectTargets(["app/web-old/index.ts", "pkg/schemax/a.ts"])).toEqual({
      web: false,
      admin: false,
    });
  });
});

test("isIgnored", () => {
  expect(isIgnored("a/b/Foo.stories.tsx")).toBe(true);
  expect(isIgnored("a/b/foo.test.ts")).toBe(true);
  expect(isIgnored("a/.storybook/main.ts")).toBe(true);
  expect(isIgnored("a/b/foo.ts")).toBe(false);
});
