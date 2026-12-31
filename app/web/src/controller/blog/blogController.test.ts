import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { ok, toPaginated } from "@portfolio/schema";
import type { BlogListScope, IBlogInteractor } from "../../usecase/blog";
import type { Audience } from "../baseController";
import { BlogController } from "./blogController";

// NOTE: Usecase はモックにし、呼び出し元ごとに呼べるメソッドと、一覧・詳細の扱いの違いを確かめる
const setup = (audience: Audience) => {
  const calls: string[] = [];
  const scopes: BlogListScope[] = [];
  const record =
    <T>(name: string, value: T) =>
    async () => {
      calls.push(name);
      return ok(value);
    };
  const interactor: IBlogInteractor = {
    list: async (_query, scope) => {
      calls.push("list");
      scopes.push(scope);
      return ok(toPaginated([], 0, { page: 1, perPage: 20 }));
    },
    getPublished: record("getPublished", {} as never),
    getPublishedSummary: record("getPublishedSummary", {} as never),
    getPublishedContent: record("getPublishedContent", {} as never),
    get: record("get", {} as never),
    create: record("create", {} as never),
    update: record("update", {} as never),
    generateSummary: record("generateSummary", null),
    delete: record("delete", null),
  };
  return { controller: new BlogController(interactor, audience), calls, scopes };
};

const ID = "0193b2c4-0000-7000-8000-000000000001";
const INPUT = { title: "タイトル", body: "本文" };

describe("BlogController", () => {
  test("public は一覧 (公開済みのみ) と詳細 (閲覧数を加算する側) だけを呼べる", async () => {
    const { controller, calls, scopes } = setup("public");
    await controller.list();
    await controller.get(ID, { userAgent: "Mozilla/5.0" });
    await controller.getPublishedSummary(ID);
    await controller.getPublishedContent(ID);
    expect(scopes).toEqual([{ includeDrafts: false }]);

    const forbidden = [
      controller.create(INPUT),
      controller.update(ID, INPUT),
      controller.generateSummary(ID),
      controller.delete(ID),
    ];
    for (const result of await Promise.all(forbidden)) {
      expect(result).toMatchObject({ ok: false, error: { code: "FORBIDDEN" } });
    }
    expect(calls).toEqual(["list", "getPublished", "getPublishedSummary", "getPublishedContent"]);
  });

  test("admin は公開済みの概要・全文 (OGP 画像・RSS のルート用) 以外を呼べ、一覧は下書きを含め、詳細は閲覧数を加算しない側を呼ぶ", async () => {
    const { controller, calls, scopes } = setup("admin");
    await controller.list();
    await controller.get(ID);
    await controller.create(INPUT);
    await controller.update(ID, INPUT);
    await controller.generateSummary(ID);
    await controller.delete(ID);
    expect(await controller.getPublishedSummary(ID)).toMatchObject({
      ok: false,
      error: { code: "FORBIDDEN" },
    });
    expect(await controller.getPublishedContent(ID)).toMatchObject({
      ok: false,
      error: { code: "FORBIDDEN" },
    });
    expect(calls).toEqual(["list", "get", "create", "update", "generateSummary", "delete"]);
    expect(scopes).toEqual([{ includeDrafts: true }]);
  });
});
