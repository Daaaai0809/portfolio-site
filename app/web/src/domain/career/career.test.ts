import { describe, expect, test } from "bun:test";
import { Career } from "./career";

const career = () =>
  new Career({
    id: "0193b2c4-0000-7000-8000-000000000001",
    iconKey: null,
    organization: "組織",
    department: "部署",
    summary: null,
    startDate: "2020-04-01",
    endDate: null,
    sortOrder: 0,
    createdAt: new Date(0),
    updatedAt: new Date(0),
  });

describe("Career", () => {
  test("フィールドは外から直接参照できず、アクセサ経由で読み書きする", () => {
    const entity = career();
    expect(Object.keys(entity)).toEqual([]);
    entity.organization = "新しい組織";
    entity.endDate = "2021-03-31";
    expect(entity.organization).toBe("新しい組織");
    expect(entity.isCurrent).toBe(false);
  });

  test("id / createdAt / updatedAt は変更できない", () => {
    const entity = career();
    expect(() => {
      (entity as unknown as { id: string }).id = "other";
    }).toThrow();
    expect(entity.id).toBe("0193b2c4-0000-7000-8000-000000000001");
  });

  test("content で内容をまとめて読み書きする", () => {
    const entity = career();
    entity.content = { ...entity.content, organization: "X", department: null };
    expect(entity.content).toEqual({
      iconKey: null,
      organization: "X",
      department: null,
      summary: null,
      startDate: "2020-04-01",
      endDate: null,
    });
  });
});
