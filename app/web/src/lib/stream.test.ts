import { describe, expect, test } from "bun:test";
import { prependHead, readAll, readHead } from "./stream";

/** チャンクごとに流す byte stream */
const streamOf = (...chunks: number[][]) =>
  new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(new Uint8Array(chunk));
      controller.close();
    },
  });

const bytesOf = async (stream: ReadableStream<Uint8Array>) => [
  ...new Uint8Array(await new Response(stream).arrayBuffer()),
];

describe("readAll", () => {
  test("宣言したサイズと一致するときだけ中身を返す", async () => {
    expect(await readAll(streamOf([1, 2], [3]), 3)).toEqual(new Uint8Array([1, 2, 3]));
    expect(await readAll(streamOf([1, 2], [3]), 4)).toBeNull();
    expect(await readAll(streamOf([1, 2], [3]), 2)).toBeNull();
  });
});

describe("readHead / prependHead", () => {
  test("先頭は指定したバイト数を超えるまでチャンクを読む", async () => {
    const reader = streamOf([1], [2, 3], [4]).getReader();
    expect(await readHead(reader, 2)).toEqual(new Uint8Array([1, 2, 3]));
    expect(await readHead(reader, 10)).toEqual(new Uint8Array([4]));
  });

  test("読んだ先頭と続きをつなぎ直す", async () => {
    const reader = streamOf([1], [2, 3], [4, 5]).getReader();
    const head = await readHead(reader, 2);
    expect(await bytesOf(prependHead(head, reader))).toEqual([1, 2, 3, 4, 5]);
  });
});
