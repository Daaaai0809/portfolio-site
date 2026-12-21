import { describe, expect, test } from "bun:test";
import { Tag } from "./tag";

const tag = () =>
  new Tag({
    id: "0193b2c4-0000-7000-8000-000000000001",
    name: "TypeScript",
    createdAt: new Date(0),
    updatedAt: new Date(0),
  });

describe("Tag", () => {
  test("フィールドは外から直接参照できず、アクセサ経由で読み書きする", () => {
    const entity = tag();
    expect(Object.keys(entity)).toEqual([]);
    entity.name = "Rust";
    expect(entity.name).toBe("Rust");
  });

  test("id / createdAt / updatedAt は変更できない", () => {
    const entity = tag();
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
