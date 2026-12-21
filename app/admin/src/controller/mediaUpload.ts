import { appError, err, ok, type Result } from "@portfolio/schema";

/** メディア (画像・動画) のアップロードのリクエスト (本文はファイルの中身そのもの) */
export type MediaUploadRequest = {
  /** Content-Type ヘッダー (ファイルの形式) */
  contentType: string | null;
  /** Content-Length ヘッダー */
  contentLength: string | null;
  body: ReadableStream<Uint8Array> | null;
};

/** Usecase に渡すメディアのファイル (中身はストリームのまま) */
export type MediaUploadFile = {
  contentType: string;
  /** 宣言したサイズ (Content-Length) */
  size: number;
  data: ReadableStream<Uint8Array>;
};

/**
 * アップロードのリクエストを Usecase の入力にする。サイズが分からなければ本文を読まずに捨て、エラーを返す
 * NOTE: 動画は大きいため、本文 (ファイルの中身) を multipart にせずそのまま受け取り、読み込まずに保存先へ流す
 */
export const toMediaUploadFile = async (
  request: MediaUploadRequest,
): Promise<Result<MediaUploadFile>> => {
  const size = Number(request.contentLength);
  if (!request.body || !request.contentLength || !Number.isSafeInteger(size)) {
    await request.body?.cancel().catch(() => {});
    return err(
      appError("VALIDATION_ERROR", "ファイルを選び直してください", {
        data: ["ファイルのサイズが分かりません"],
      }),
    );
  }
  // NOTE: Content-Type のパラメーター (; charset=... など) は除く
  const contentType = (request.contentType ?? "").split(";")[0]?.trim().toLowerCase() ?? "";
  return ok({ contentType, size, data: request.body });
};
