import { describe, expect, test } from "bun:test";
import { withYearDividers, yearOf } from "./timeline";

describe("yearOf", () => {
  test("所属開始日の年を返す", () => {
    expect(yearOf("2026-04-01")).toBe("2026");
  });
});

describe("withYearDividers", () => {
  test("隣り合う経歴の年が異なるときだけ、後ろの経歴の前に区切りを置く", () => {
    const items = [
      { id: "a", startDate: "2026-04-01" },
      { id: "b", startDate: "2025-10-01" },
      { id: "c", startDate: "2025-04-01" },
      { id: "d", startDate: "2022-04-01" },
    ];
    expect(withYearDividers(items).map(({ item, dividerYear }) => [item.id, dividerYear])).toEqual([
      ["a", null],
      ["b", "2025"],
      ["c", null],
      ["d", "2022"],
    ]);
  });

  test("並び順を変えない (年が戻るときも区切りを置く)", () => {
    const items = [
      { id: "a", startDate: "2024-04-01" },
      { id: "b", startDate: "2026-04-01" },
    ];
    expect(withYearDividers(items).map(({ item, dividerYear }) => [item.id, dividerYear])).toEqual([
      ["a", null],
      ["b", "2026"],
    ]);
  });

  test("空の配列は空を返す", () => {
    expect(withYearDividers([])).toEqual([]);
  });
});
