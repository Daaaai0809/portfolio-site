import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { MAX_LINK_CARDS } from "@portfolio/schema";
import { LinkCard } from "../../domain/linkCard/linkCard";
import type { ILinkCardRepository } from "../../domain/linkCard/linkCardRepository";
import { LinkCardInteractor } from "./linkCardInteractor";

// NOTE: OGP の取得元はモックにし、重複の除外・取得できなかった URL の扱い・入力の検証を確かめる
const setup = (cards: Record<string, LinkCard>) => {
  const requested: string[] = [];
  const repository: ILinkCardRepository = {
    findByUrl: async (url) => {
      requested.push(url);
      return cards[url] ?? null;
    },
  };
  return { interactor: new LinkCardInteractor(repository), requested };
};

describe("LinkCardInteractor.getLinkCards", () => {
  test("URL ごとのリンクカードを返す (取得できなかった項目は省略する)", async () => {
    const { interactor } = setup({
      "https://example.com/": new LinkCard({
        url: "https://example.com/",
        title: "Page",
        favicon: "https://example.com/icon.png",
      }),
    });
    const result = await interactor.getLinkCards(["https://example.com/"]);
    expect(result).toEqual({
      ok: true,
      data: {
        "https://example.com/": {
          url: "https://example.com/",
          title: "Page",
          favicon: "https://example.com/icon.png",
        },
      },
    });
  });

  test("取得できなかった URL は URL と favicon: null だけを返す", async () => {
    const { interactor } = setup({});
    const result = await interactor.getLinkCards(["https://example.com/"]);
    expect(result.ok && result.data["https://example.com/"]).toEqual({
      url: "https://example.com/",
      favicon: null,
    });
  });

  test("重複した URL は 1 回だけ取得する", async () => {
    const { interactor, requested } = setup({});
    await interactor.getLinkCards(["https://example.com/", "https://example.com/"]);
    expect(requested).toEqual(["https://example.com/"]);
  });

  test("http / https 以外の URL・上限を超える件数は VALIDATION_ERROR", async () => {
    const { interactor, requested } = setup({});
    const invalidUrl = await interactor.getLinkCards(["javascript:alert(1)"]);
    const tooMany = await interactor.getLinkCards(
      Array.from({ length: MAX_LINK_CARDS + 1 }, (_, i) => `https://example.com/${i}`),
    );

    expect(!invalidUrl.ok && invalidUrl.error.code).toBe("VALIDATION_ERROR");
    expect(!tooMany.ok && tooMany.error.code).toBe("VALIDATION_ERROR");
    expect(requested).toEqual([]);
  });
});
