import { appError, err, ok, type Paginated } from "@portfolio/schema";
import type {
  ProductResponse,
  ProductSummaryResponse,
  ProductTechnologyResponse,
  ProductThumbnailResponse,
} from "../../../controller/product/schema";
import type { IProductApiClient } from "../../../repositories/product/productApiClient";
import { DEFAULT_LIST_STATE, type ProductListState } from "./list-query";

// NOTE: Storybook 用のサンプルデータとモックの保存先

/** アイコン (SVG の data URL。Storybook で外部の画像を読まないため) */
const icon = (color: string, letter: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect width="16" height="16" rx="3" fill="${color}"/><text x="8" y="12" font-size="10" text-anchor="middle" fill="#fff" font-family="sans-serif">${letter}</text></svg>`,
  )}`;

/** サムネイル (16:9 の SVG の data URL) */
const thumbnail = (from: string, to: string, label: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="320" height="180" fill="url(#g)"/><text x="160" y="100" font-size="28" text-anchor="middle" fill="#fff" font-family="sans-serif">${label}</text></svg>`,
  )}`;

const DEFAULT_ICON = "/images/default-icon.svg";

export const sampleTechnologies: ProductTechnologyResponse[] = [
  {
    id: "01a2830f-0bda-729e-85f7-000000000301",
    name: "Cloudflare Workers",
    iconUrl: icon("#f38020", "C"),
  },
  { id: "01a2830f-0bda-729e-85f7-000000000302", name: "Go", iconUrl: icon("#00add8", "G") },
  { id: "01a2830f-0bda-729e-85f7-000000000303", name: "React", iconUrl: icon("#149eca", "R") },
  { id: "01a2830f-0bda-729e-85f7-000000000304", name: "TypeScript", iconUrl: icon("#3178c6", "T") },
  { id: "01a2830f-0bda-729e-85f7-000000000305", name: "自作ツール", iconUrl: DEFAULT_ICON },
];

const [workers, go, react, typescript, tool] = sampleTechnologies as [
  ProductTechnologyResponse,
  ProductTechnologyResponse,
  ProductTechnologyResponse,
  ProductTechnologyResponse,
  ProductTechnologyResponse,
];

const SAMPLE_SUMMARY = `## 概要

Cloudflare Workers と **Void** で作ったポートフォリオサイトです。

- 公開サイト: SSR
- 管理画面: Cloudflare Access で保護

https://developers.cloudflare.com/workers/

| 項目 | 内容 |
| --- | --- |
| DB | D1 |
| 画像 | R2 |
`;

/** 登録済みのサムネイル (表示順) */
const sampleThumbnails: ProductThumbnailResponse[] = [
  thumbnail("#3178c6", "#f38020", "Portfolio"),
  thumbnail("#6f1e9b", "#210033", "Home"),
  thumbnail("#00add8", "#0b3d4c", "Admin"),
].map((url, i) => ({ id: `01a2830f-0bda-729e-85f7-00000000050${i + 1}`, url }));

export const sampleProduct: ProductResponse = {
  id: "01a2830f-0bda-729e-85f7-000000000401",
  title: "ポートフォリオサイト",
  thumbnailUrl: sampleThumbnails[0]?.url ?? null,
  thumbnails: sampleThumbnails,
  status: "published",
  publishedAt: "2026-12-01T03:00:00.000Z",
  views: 1234,
  technologies: [workers, react, typescript],
  createdAt: "2026-11-30T12:00:00.000Z",
  updatedAt: "2026-12-05T09:30:00.000Z",
  summary: SAMPLE_SUMMARY,
};

const { summary: _summary, thumbnails: _thumbnails, ...sampleProductSummary } = sampleProduct;

const summaries: ProductSummaryResponse[] = [
  sampleProductSummary,
  {
    id: "01a2830f-0bda-729e-85f7-000000000402",
    title: "CLI のタスク管理ツール",
    thumbnailUrl: thumbnail("#00add8", "#0b3d4c", "tasks"),
    status: "published",
    publishedAt: "2026-11-20T01:00:00.000Z",
    views: 532,
    technologies: [go, tool],
    createdAt: "2026-11-19T10:00:00.000Z",
    updatedAt: "2026-11-20T01:00:00.000Z",
  },
  {
    id: "01a2830f-0bda-729e-85f7-000000000403",
    title: "作りかけの Product (とても長いタイトルの例。一覧で折り返して表示されることを確認する)",
    thumbnailUrl: null,
    status: "draft",
    publishedAt: null,
    views: 0,
    technologies: [],
    createdAt: "2026-12-10T08:00:00.000Z",
    updatedAt: "2026-12-12T22:15:00.000Z",
  },
];

/** 一覧のページ (total を大きくするとページ送りを確認できる) */
export const samplePage = (
  items: ProductSummaryResponse[] = summaries,
  { page = 1, total = items.length }: { page?: number; total?: number } = {},
): Paginated<ProductSummaryResponse> => ({
  items,
  page,
  perPage: 20,
  total,
  totalPages: Math.max(1, Math.ceil(total / 20)),
});

export const sampleState = (state: Partial<ProductListState> = {}): ProductListState => ({
  ...DEFAULT_LIST_STATE,
  ...state,
});

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};

/** メモリ上に保存するモック。fail を渡すと、その操作は失敗を返す */
export const createMockApi = ({
  delay = 600,
  fail = [],
}: { delay?: number; fail?: (keyof IProductApiClient)[] } = {}): IProductApiClient => {
  const failure = (message: string) => err(appError("INTERNAL_ERROR", message));
  const technologies = [...sampleTechnologies];
  /** Product ごとの登録済みのサムネイル */
  const registered = new Map([[sampleProduct.id, sampleProduct.thumbnails]]);
  const save = (id: string, form: FormData, base?: ProductResponse) => {
    const title = text(form, "title").trim();
    const summary = text(form, "summary");
    const fieldErrors: Record<string, string[]> = {};
    if (!title) fieldErrors.title = ["タイトルを入力してください"];
    if (!summary.trim()) fieldErrors.summary = ["概要を入力してください"];
    if (Object.keys(fieldErrors).length > 0) {
      return err(appError("VALIDATION_ERROR", "入力内容に誤りがあります", fieldErrors));
    }
    // NOTE: 新しい技術名は登録し、同じ名前があればそれに紐付ける (web の AdminService と同じ)
    for (const name of form.getAll("newTechnologyNames")) {
      if (typeof name !== "string" || !name.trim()) continue;
      if (technologies.some((technology) => technology.name === name.trim())) continue;
      technologies.push({ id: crypto.randomUUID(), name: name.trim(), iconUrl: DEFAULT_ICON });
    }
    const ids = form.getAll("technologyIds");
    const names = form.getAll("newTechnologyNames").map((name) => String(name).trim());
    const thumbnails = form.getAll("thumbnails").flatMap((value) => {
      if (typeof value !== "string") {
        return [{ id: crypto.randomUUID(), url: URL.createObjectURL(value) }];
      }
      return registered.get(id)?.filter((thumbnail) => thumbnail.id === value) ?? [];
    });
    registered.set(id, thumbnails);
    const now = new Date().toISOString();
    const status = text(form, "status") === "published" ? "published" : "draft";
    return ok<ProductResponse>({
      id,
      title,
      summary,
      thumbnailUrl: thumbnails[0]?.url ?? null,
      thumbnails,
      status,
      publishedAt: base?.publishedAt ?? (status === "published" ? now : null),
      views: base?.views ?? 0,
      technologies: technologies
        .filter((technology) => ids.includes(technology.id) || names.includes(technology.name))
        .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0)),
      createdAt: base?.createdAt ?? now,
      updatedAt: now,
    });
  };
  return {
    async create(form) {
      await sleep(delay);
      if (fail.includes("create")) return failure("保存に失敗しました (モック)");
      return save(crypto.randomUUID(), form);
    },
    async update(id, form) {
      await sleep(delay);
      if (fail.includes("update")) return failure("保存に失敗しました (モック)");
      return save(id, form, sampleProduct.id === id ? sampleProduct : undefined);
    },
    async delete() {
      await sleep(delay);
      if (fail.includes("delete")) return failure("削除に失敗しました (モック)");
      return ok(null);
    },
    async deleteThumbnail(id, thumbnailId) {
      await sleep(delay);
      if (fail.includes("deleteThumbnail")) return failure("削除に失敗しました (モック)");
      registered.set(
        id,
        (registered.get(id) ?? []).filter((thumbnail) => thumbnail.id !== thumbnailId),
      );
      return ok(null);
    },
    async uploadMedia(file) {
      await sleep(file.type.startsWith("video/") ? delay * 3 : delay);
      if (fail.includes("uploadMedia")) {
        return err(
          appError("VALIDATION_ERROR", "ファイルの中身が形式と一致しません", {
            data: [`${file.type} のファイルではありません (モック)`],
          }),
        );
      }
      // NOTE: Storybook の dev サーバー (.storybook/vite.config.ts の mockMedia) に置き、http の URL で表示する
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
