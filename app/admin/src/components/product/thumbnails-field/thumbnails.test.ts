import { describe, expect, test } from "bun:test";
import { addFiles, moveThumbnail, sameThumbnails, toEditorThumbnails } from "./thumbnails";

const registered = ["a", "b", "c"].map((id) => ({ id, url: `https://example.com/${id}.png` }));
const file = (name: string) => new File([new Uint8Array(1)], name, { type: "image/png" });

describe("エディタのサムネイル", () => {
  test("選んだ画像を末尾に加え、5 枚を超える分は加えない", () => {
    const files = [file("1.png"), file("2.png"), file("3.png")];
    const { thumbnails, rejected } = addFiles(toEditorThumbnails(registered), files);
    expect(thumbnails.map((t) => t.file?.name ?? t.id)).toEqual(["a", "b", "c", "1.png", "2.png"]);
    expect(rejected).toBe(1);
    expect(addFiles(thumbnails, [file("4.png")])).toEqual({ thumbnails, rejected: 1 });
  });

  test("指定した位置に移す", () => {
    const thumbnails = toEditorThumbnails(registered);
    expect(moveThumbnail(thumbnails, 2, 0).map((t) => t.id)).toEqual(["c", "a", "b"]);
    expect(moveThumbnail(thumbnails, 0, 1).map((t) => t.id)).toEqual(["b", "a", "c"]);
  });

  test("並べ替え・追加があれば、登録済みの内容と違うと判定する", () => {
    const thumbnails = toEditorThumbnails(registered);
    expect(sameThumbnails(thumbnails, registered)).toBe(true);
    expect(sameThumbnails([], undefined)).toBe(true);
    expect(sameThumbnails(moveThumbnail(thumbnails, 0, 1), registered)).toBe(false);
    expect(sameThumbnails(addFiles(thumbnails, [file("1.png")]).thumbnails, registered)).toBe(
      false,
    );
  });
});
