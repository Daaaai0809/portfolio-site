import { defineHandler } from "void";
import { jsonResult } from "../../../src/controller/httpResponse";
import { blogController } from "../../../src/di/container";

/**
 * 本文に挿入するメディア (画像・動画) をアップロードし、配信 URL を返す
 * 本文はファイルの中身そのもの (Content-Type: ファイルの形式)。動画は大きいため読み込まずに web へ流す
 */
export const POST = defineHandler(async (c) =>
  jsonResult(
    await blogController(c.env).uploadMedia({
      contentType: c.req.header("content-type") ?? null,
      contentLength: c.req.header("content-length") ?? null,
      body: c.req.raw.body,
    }),
  ),
);
