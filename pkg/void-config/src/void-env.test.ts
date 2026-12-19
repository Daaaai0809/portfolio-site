import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isTarget, LOCK_FILE, type RunVoid, withTargetLock } from "./void-env";

describe("withTargetLock", () => {
  let root: string;
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "void-env-"));
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  const read = (name: string) => readFileSync(join(root, name), "utf8");

  test("環境の記録を void.lock.json として置き、終わったら戻す", async () => {
    writeFileSync(join(root, "void.lock.dev.json"), "dev");
    writeFileSync(join(root, "void.lock.production.json"), "production");
    const run: RunVoid = async (args, env) => {
      expect(args).toEqual(["deploy", "--platform", "cloudflare"]);
      expect(env).toEqual({ PORTFOLIO_ENV: "dev" });
      expect(read(LOCK_FILE)).toBe("dev");
      writeFileSync(join(root, LOCK_FILE), "dev updated");
      return 0;
    };
    expect(await withTargetLock(root, "dev", ["deploy", "--platform", "cloudflare"], run)).toBe(0);
    expect(existsSync(join(root, LOCK_FILE))).toBe(false);
    expect(read("void.lock.dev.json")).toBe("dev updated");
    expect(read("void.lock.production.json")).toBe("production");
  });

  test("初回は記録がなくても実行し、作られた記録をその環境に保存する", async () => {
    const run: RunVoid = async () => {
      expect(existsSync(join(root, LOCK_FILE))).toBe(false);
      writeFileSync(join(root, LOCK_FILE), "created");
      return 0;
    };
    await withTargetLock(root, "production", ["deploy"], run);
    expect(read("void.lock.production.json")).toBe("created");
  });

  test("失敗しても記録を戻し、終了コードを返す", async () => {
    const run: RunVoid = async () => {
      writeFileSync(join(root, LOCK_FILE), "partial");
      return 1;
    };
    expect(await withTargetLock(root, "dev", ["deploy"], run)).toBe(1);
    expect(read("void.lock.dev.json")).toBe("partial");
    expect(existsSync(join(root, LOCK_FILE))).toBe(false);
  });

  test("例外でも記録を戻す", async () => {
    writeFileSync(join(root, "void.lock.dev.json"), "dev");
    const run: RunVoid = async () => {
      throw new Error("boom");
    };
    await expect(withTargetLock(root, "dev", ["deploy"], run)).rejects.toThrow("boom");
    expect(read("void.lock.dev.json")).toBe("dev");
    expect(existsSync(join(root, LOCK_FILE))).toBe(false);
  });

  test("void.lock.json が残っていれば実行しない", async () => {
    writeFileSync(join(root, LOCK_FILE), "unknown");
    let called = false;
    const run: RunVoid = async () => {
      called = true;
      return 0;
    };
    await expect(withTargetLock(root, "dev", ["deploy"], run)).rejects.toThrow("残っています");
    expect(called).toBe(false);
    expect(read(LOCK_FILE)).toBe("unknown");
  });
});

test("isTarget", () => {
  expect(isTarget("dev")).toBe(true);
  expect(isTarget("production")).toBe(true);
  expect(isTarget("local")).toBe(false);
  expect(isTarget(undefined)).toBe(false);
});
