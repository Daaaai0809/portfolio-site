import { describe, expect, test } from "bun:test";
import { Technology } from "./technology";

const technology = () =>
  new Technology({
    id: "0193b2c4-0000-7000-8000-000000000001",
    name: "TypeScript",
    iconKey: null,
    createdAt: new Date(0),
    updatedAt: new Date(0),
  });

describe("Technology", () => {
  test("フィールドは外から直接参照できず、アクセサ経由で読み書きする", () => {
    const entity = technology();
    expect(Object.keys(entity)).toEqual([]);
    entity.content = { name: "Rust", iconKey: "technologies/a.png" };
    expect(entity.name).toBe("Rust");
    expect(entity.iconKey).toBe("technologies/a.png");
    expect(entity.content).toEqual({ name: "Rust", iconKey: "technologies/a.png" });
  });

  test("id / createdAt / updatedAt は変更できない", () => {
    const entity = technology();
    expect(() => {
      (entity as unknown as { id: string }).id = "other";
    }).toThrow();
    expect(() => {
      (entity as unknown as { createdAt: Date }).createdAt = new Date();
    }).toThrow();
    expect(() => {
      (entity as unknown as { updatedAt: Date }).updatedAt = new Date();
    }).toThrow();
  });
});
