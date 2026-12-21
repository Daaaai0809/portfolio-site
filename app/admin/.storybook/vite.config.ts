import { randomUUID } from "node:crypto";
import { defineConfig, type Plugin } from "vite";

const MOCK_MEDIA_PATH = "/__mock-media/";

/**
 * story のメディアのアップロードのモック (createMockApi の uploadMedia)
 *
 * POST /__mock-media/ で受け取ったファイルをメモリに置き、GET /__mock-media/<id> で返す。
 * NOTE: 本文の画像・動画の URL は sanitize で http / https に限られ、blob: の URL はプレビューに出ないため、
 *       Storybook の dev サーバーから http の URL で配信する。dev サーバーを止めると消える
 */
const mockMedia = (): Plugin => ({
  name: "mock-media",
  configureServer(server) {
    const files = new Map<string, { type: string; body: Buffer }>();
    server.middlewares.use(MOCK_MEDIA_PATH, (req, res) => {
      if (req.method === "POST") {
        const chunks: Buffer[] = [];
        req.on("data", (chunk: Buffer) => chunks.push(chunk));
        req.on("end", () => {
          const type = req.headers["content-type"] ?? "application/octet-stream";
          // NOTE: 動画は URL の拡張子 (mp4 / webm) で <video> になるため、形式から拡張子を付ける (image/svg+xml → svg)
          const id = `${randomUUID()}.${type.split("/")[1]?.split("+")[0] ?? "bin"}`;
          files.set(id, { type, body: Buffer.concat(chunks) });
          res.setHeader("content-type", "application/json");
          res.end(JSON.stringify({ url: `${MOCK_MEDIA_PATH}${id}` }));
        });
        return;
      }
      const file = files.get((req.url ?? "").replace(/^\//, "").split("?")[0] ?? "");
      if (!file) {
        res.statusCode = 404;
        res.end();
        return;
      }
      res.setHeader("content-type", file.type);
      res.setHeader("content-length", file.body.length);
      res.end(file.body);
    });
  },
});

// NOTE: Storybook 用の Vite の設定。admin の vite.config.ts は Void のプラグイン (Worker の dev サーバー) を含み、
//       Storybook で読むと Worker まで起動して Access の設定がないエラーになるため読ませない。
//       必要なプラグイン (vanilla-extract) は main.ts の viteFinal で足す
export default defineConfig({ plugins: [mockMedia()] });
