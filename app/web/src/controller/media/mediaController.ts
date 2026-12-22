import type { Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type {
  IMediaInteractor,
  ImageUploadContentInput,
  MediaUploadContentInput,
  ProductThumbnailUploadContentInput,
  UploadedImageOutput,
  UploadedMediaOutput,
} from "../../usecase/media";
import { type Audience, BaseController, type Permissions } from "../baseController";

type MediaMethod = "uploadImage" | "uploadProductThumbnail" | "uploadMedia" | "deleteImage";

/** 保存・削除は admin (AdminService) からのみ呼び出せる */
const PERMISSIONS: Permissions<MediaMethod> = {
  uploadImage: ["admin"],
  uploadProductThumbnail: ["admin"],
  uploadMedia: ["admin"],
  deleteImage: ["admin"],
};

/** メディア (画像・動画) の保存・削除の入り口。AdminService (RPC) から呼び出す */
@injectable()
export class MediaController extends BaseController<MediaMethod> {
  constructor(
    @inject(TOKENS.MEDIA_INTERACTOR) private readonly interactor: IMediaInteractor,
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
}
