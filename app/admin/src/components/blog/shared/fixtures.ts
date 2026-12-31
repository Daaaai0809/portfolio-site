import { appError, err, ok, type Paginated } from "@portfolio/schema";
import type { BlogTag } from "../../../domain/blog/blog";
import type { IBlogApiClient } from "../../../repositories/blog/blogApiClient";
import type { ITagApiClient } from "../../../repositories/tag/tagApiClient";
import type { BlogResponse, BlogSummaryResponse } from "../../../controller/blog/schema";
import { type BlogListState, DEFAULT_LIST_STATE } from "./list-query";

// NOTE: Storybook 用のサンプルデータとモックの保存先

export const sampleTags: BlogTag[] = [
  { id: "01a2830f-0bda-729e-85f7-000000000101", name: "Cloudflare" },
  { id: "01a2830f-0bda-729e-85f7-000000000102", name: "React" },
  { id: "01a2830f-0bda-729e-85f7-000000000103", name: "TypeScript" },
  { id: "01a2830f-0bda-729e-85f7-000000000104", name: "雑記" },
];

const [cloudflare, react, typescript, zakki] = sampleTags as [BlogTag, BlogTag, BlogTag, BlogTag];

const SAMPLE_BODY = `## はじめに

Cloudflare Workers と **Void** でポートフォリオを作りました。

- 公開サイト: SSR
- 管理画面: Cloudflare Access で保護

https://developers.cloudflare.com/workers/

\`\`\`ts
export default {
  fetch: () => new Response("hello"),
};
\`\`\`

数式も書けます: $E = mc^2$

| 項目 | 内容 |
| --- | --- |
| DB | D1 |
| 画像 | R2 |
`;

export const sampleBlog: BlogResponse = {
  id: "01a2830f-0bda-729e-85f7-000000000201",
  title: "Cloudflare Workers でポートフォリオを作る",
  summary:
    "Cloudflare Workers と Void を使い、公開サイトと管理画面からなるポートフォリオを作った記録。公開サイトは SSR で配信し、管理画面は Cloudflare Access で保護する構成を取る。データベースには D1、画像の保存には R2 を使い、サーバーを管理せずに Cloudflare のサービスだけで完結させている。Workers の最小のコード例を示しながら、リンクカードや数式、表といった記事で使える Markdown の記法もあわせて紹介し、個人サイトを作るときの構成の参考になる内容をまとめている。",
  status: "published",
  publishedAt: "2026-12-01T03:00:00.000Z",
  views: 1234,
  tags: [cloudflare, typescript],
  createdAt: "2026-11-30T12:00:00.000Z",
  updatedAt: "2026-12-05T09:30:00.000Z",
  body: SAMPLE_BODY,
};

const summaries: BlogSummaryResponse[] = [
  {
    id: sampleBlog.id,
    title: sampleBlog.title,
    summary: sampleBlog.summary,
    status: sampleBlog.status,
    publishedAt: sampleBlog.publishedAt,
    views: sampleBlog.views,
    tags: sampleBlog.tags,
    createdAt: sampleBlog.createdAt,
    updatedAt: sampleBlog.updatedAt,
  },
  {
    id: "01a2830f-0bda-729e-85f7-000000000202",
    title: "React 19 の Server Components を試す",
    summary: null,
    status: "published",
    publishedAt: "2026-11-20T01:00:00.000Z",
    views: 532,
    tags: [react, typescript],
    createdAt: "2026-11-19T10:00:00.000Z",
    updatedAt: "2026-11-20T01:00:00.000Z",
  },
  {
    id: "01a2830f-0bda-729e-85f7-000000000203",
    title: "書きかけのメモ (とても長いタイトルの例。一覧で折り返して表示されることを確認する)",
    summary: null,
    status: "draft",
    publishedAt: null,
    views: 0,
    tags: [],
    createdAt: "2026-12-10T08:00:00.000Z",
    updatedAt: "2026-12-12T22:15:00.000Z",
  },
  {
    id: "01a2830f-0bda-729e-85f7-000000000204",
    title: "年末の振り返り",
    summary: null,
    status: "draft",
    publishedAt: "2026-01-01T00:00:00.000Z",
    views: 87,
    tags: [zakki],
    createdAt: "2025-12-31T15:00:00.000Z",
    updatedAt: "2026-12-18T05:00:00.000Z",
  },
];

/** 一覧のページ (total を大きくするとページ送りを確認できる) */
export const samplePage = (
  items: BlogSummaryResponse[] = summaries,
  { page = 1, total = items.length }: { page?: number; total?: number } = {},
): Paginated<BlogSummaryResponse> => ({
  items,
  page,
  perPage: 20,
  total,
  totalPages: Math.max(1, Math.ceil(total / 20)),
});

export const sampleState = (state: Partial<BlogListState> = {}): BlogListState => ({
  ...DEFAULT_LIST_STATE,
  ...state,
});

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** メモリ上に保存するモック。fail を渡すと、その操作は失敗を返す */
export const createMockApi = ({
  delay = 600,
  fail = [],
}: { delay?: number; fail?: (keyof IBlogApiClient)[] } = {}): IBlogApiClient => {
  const failure = (message: string) => err(appError("INTERNAL_ERROR", message));
  const save = (
    id: string,
    input: Parameters<IBlogApiClient["create"]>[0],
    base?: BlogResponse,
  ) => {
    const fieldErrors: Record<string, string[]> = {};
    if (!input.title.trim()) fieldErrors.title = ["タイトルを入力してください"];
    if (!input.body.trim()) fieldErrors.body = ["本文を入力してください"];
    if (Object.keys(fieldErrors).length > 0) {
      return err(appError("VALIDATION_ERROR", "入力内容に誤りがあります", fieldErrors));
    }
    const now = new Date().toISOString();
    const status = input.status === "published" ? "published" : "draft";
    return ok<BlogResponse>({
      id,
      title: input.title.trim(),
      body: input.body,
      // NOTE: 本文を変えて保存すると要約が消え、応答を返した後に生成し直される
      summary: base?.body === input.body ? base.summary : null,
      status,
      publishedAt: base?.publishedAt ?? (status === "published" ? now : null),
      views: base?.views ?? 0,
      tags: sampleTags.filter((tag) => input.tagIds.includes(tag.id)),
      createdAt: base?.createdAt ?? now,
      updatedAt: now,
    });
  };
  return {
    async create(input) {
      await sleep(delay);
      if (fail.includes("create")) return failure("保存に失敗しました (モック)");
      return save(crypto.randomUUID(), input);
    },
    async update(id, input) {
      await sleep(delay);
      if (fail.includes("update")) return failure("保存に失敗しました (モック)");
      return save(id, input, sampleBlog.id === id ? sampleBlog : undefined);
    },
    async delete() {
      await sleep(delay);
      if (fail.includes("delete")) return failure("削除に失敗しました (モック)");
      return ok(null);
    },
    async uploadMedia(file) {
      // NOTE: 動画は少し長めに待つ (アップロード中の表示を確認できるように)
      await sleep(file.type.startsWith("video/") ? delay * 3 : delay);
      if (fail.includes("uploadMedia")) {
        return err(
          appError("VALIDATION_ERROR", "ファイルの中身が形式と一致しません", {
            data: [`${file.type} のファイルではありません (モック)`],
          }),
        );
      }
      // NOTE: Storybook の dev サーバー (.storybook/vite.config.ts の mockMedia) に置き、http の URL で表示する。
      //       本文の画像・動画の URL は http / https に限られ、blob: の URL はプレビューに出ないため
      const response = await fetch("/__mock-media/", {
        method: "POST",
        headers: { "content-type": file.type },
        body: file,
      });
      const { url } = (await response.json()) as { url: string };
      return ok({ url: new URL(url, location.href).href });
    },
    async linkCards(urls) {
      await sleep(delay);
      if (fail.includes("linkCards")) return failure("取得に失敗しました (モック)");
      return ok(
        Object.fromEntries(
          urls.map((url) => [
            url,
            {
              url,
              title: "Cloudflare Workers · Cloudflare Workers docs",
              description: "Build serverless applications and deploy instantly across the globe.",
              siteName: "Cloudflare Docs",
            },
          ]),
        ),
      );
    },
  };
};

/** タグの作成のモック。空欄・既存のタグ名はエラーにする */
export const createMockTagApi = ({
  delay = 400,
  fail = false,
}: { delay?: number; fail?: boolean } = {}): Pick<ITagApiClient, "create"> => {
  const names = new Set(sampleTags.map((tag) => tag.name));
  return {
    async create({ name }) {
      await sleep(delay);
      if (fail) return err(appError("INTERNAL_ERROR", "保存に失敗しました (モック)"));
      const value = name.trim();
      if (!value) {
        return err(
          appError("VALIDATION_ERROR", "入力内容に誤りがあります", {
            name: ["タグ名を入力してください"],
          }),
        );
      }
      if (names.has(value)) {
        return err(
          appError("CONFLICT", "同じ名前のタグがすでにあります", {
            name: [`「${value}」はすでに使われています`],
          }),
        );
      }
      names.add(value);
      const now = new Date().toISOString();
      return ok({
        id: crypto.randomUUID(),
        name: value,
        blogCount: 0,
        createdAt: now,
        updatedAt: now,
      });
    },
  };
};
