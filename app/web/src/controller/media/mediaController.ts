import type { Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type {
  IMediaInteractor,
  ImageUploadContentInput,
  IUnusedMediaRemover,
  MediaUploadContentInput,
  ProductThumbnailUploadContentInput,
  RemovedMediaOutput,
  UploadedImageOutput,
  UploadedMediaOutput,
} from "../../usecase/media";
import { type Audience, BaseController, type Permissions } from "../baseController";

type MediaMethod =
  "uploadImage" | "uploadProductThumbnail" | "uploadMedia" | "deleteImage" | "removeAllUnused";

/** 保存・削除は admin (AdminService) から、使われていないメディアの片付けは定期実行からのみ呼び出せる */
const PERMISSIONS: Permissions<MediaMethod> = {
  uploadImage: ["admin"],
  uploadProductThumbnail: ["admin"],
  uploadMedia: ["admin"],
  deleteImage: ["admin"],
  removeAllUnused: ["scheduled"],
};

/** メディア (画像・動画) の保存・削除の入り口。AdminService (RPC) と定期実行 (crons/) から呼び出す */
@injectable()
export class MediaController extends BaseController<MediaMethod> {
  constructor(
    @inject(TOKENS.MEDIA_INTERACTOR) private readonly interactor: IMediaInteractor,
    @inject(TOKENS.UNUSED_MEDIA_REMOVER) private readonly unusedMedia: IUnusedMediaRemover,
    @inject(TOKENS.AUDIENCE) audience: Audience,
  ) {
    super(audience, PERMISSIONS);
  }

  uploadImage(input: ImageUploadContentInput): Promise<Result<UploadedImageOutput>> {
    return this.valid("uploadImage", () => this.interactor.uploadImage(input));
  }

  uploadProductThumbnail(
    input: ProductThumbnailUploadContentInput,
  ): Promise<Result<UploadedMediaOutput>> {
    return this.valid("uploadProductThumbnail", () =>
      this.interactor.uploadProductThumbnail(input),
    );
  }

  uploadMedia(input: MediaUploadContentInput): Promise<Result<UploadedMediaOutput>> {
    return this.valid("uploadMedia", () => this.interactor.uploadMedia(input));
  }

  deleteImage(key: string | null): Promise<Result<null>> {
    return this.valid("deleteImage", () => this.interactor.deleteImage(key));
  }

  /** どの本文からも使われていないメディアを片付ける */
  removeAllUnused(now: Date): Promise<Result<RemovedMediaOutput>> {
    return this.valid("removeAllUnused", () => this.unusedMedia.removeAllUnused(now));
  }
}
