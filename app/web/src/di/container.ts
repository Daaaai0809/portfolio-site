import "reflect-metadata";
import { Container } from "inversify";
import type { WebBindings } from "../bindings";
import type { Audience } from "../controller/baseController";
import { BlogController } from "../controller/blog/blogController";
import { CareerController } from "../controller/career/careerController";
import { HealthController } from "../controller/health/healthController";
import { LinkCardController } from "../controller/linkCard/linkCardController";
import { MediaController } from "../controller/media/mediaController";
import { OgImageController } from "../controller/ogImage/ogImageController";
import { TagController } from "../controller/tag/tagController";
import type { IBlogRepository } from "../domain/blog/blogRepository";
import type { ICareerRepository } from "../domain/career/careerRepository";
import type { IHealthRepository } from "../domain/health/healthRepository";
import type { ILinkCardRepository } from "../domain/linkCard/linkCardRepository";
import type { IOgImageCache } from "../domain/ogImage/ogImageCache";
import type { IOgImageRenderer } from "../domain/ogImage/ogImageRenderer";
import type { IStorage } from "../domain/storage/storage";
import type { ITagRepository } from "../domain/tag/tagRepository";
import { OgImageCache } from "../infra/cache/ogImage/ogImageCache";
import { BlogRepository } from "../infra/d1/blog/blogRepository";
import { CareerRepository } from "../infra/d1/career/careerRepository";
import { createDb, type Database } from "../infra/d1/db";
import { HealthRepository } from "../infra/d1/health/healthRepository";
import { TagRepository } from "../infra/d1/tag/tagRepository";
import { OgImageRenderer } from "../infra/og/ogImage/ogImageRenderer";
import { LinkCardRepository } from "../infra/ogp/linkCard/linkCardRepository";
import { ObjectStorage } from "../infra/r2/storage/objectStorage";
import { BlogInteractor, type IBlogInteractor } from "../usecase/blog/blogInteractor";
import { CareerInteractor, type ICareerInteractor } from "../usecase/career/careerInteractor";
import { HealthInteractor, type IHealthInteractor } from "../usecase/health/healthInteractor";
import {
  type ILinkCardInteractor,
  LinkCardInteractor,
} from "../usecase/linkCard/linkCardInteractor";
import { type IMediaInteractor, MediaInteractor } from "../usecase/media/mediaInteractor";
import { type IOgImageInteractor, OgImageInteractor } from "../usecase/ogImage/ogImageInteractor";
import { type ITagInteractor, TagInteractor } from "../usecase/tag/tagInteractor";
import { TOKENS } from "./tokens";

/**
 * リクエストごとの DI コンテナを作る
 * NOTE: Workers の binding (env) はリクエストの処理中にしか受け取れないため、コンテナもリクエストごとに作る
 * @param audience Controller の呼び出し元。公開サイトのルートは "public"、AdminService (RPC) は "admin"
 */
export const createContainer = (env: WebBindings, audience: Audience): Container => {
  const container = new Container({ defaultScope: "Singleton" });

  container.bind<Audience>(TOKENS.AUDIENCE).toConstantValue(audience);

  // Infra が使う外部サービスの binding
  container.bind<Database>(TOKENS.DATABASE).toConstantValue(createDb(env.DB));
  container.bind<R2Bucket>(TOKENS.STORAGE_BUCKET).toConstantValue(env.BUCKET);
  container.bind<string>(TOKENS.ASSETS_BASE_URL).toConstantValue(env.ASSETS_BASE_URL);

  // Infra
  container.bind<ICareerRepository>(TOKENS.CAREER_REPOSITORY).to(CareerRepository);
  container.bind<ITagRepository>(TOKENS.TAG_REPOSITORY).to(TagRepository);
  container.bind<IBlogRepository>(TOKENS.BLOG_REPOSITORY).to(BlogRepository);
  container.bind<IStorage>(TOKENS.STORAGE).to(ObjectStorage);
  container.bind<IHealthRepository>(TOKENS.HEALTH_REPOSITORY).to(HealthRepository);
  container.bind<ILinkCardRepository>(TOKENS.LINK_CARD_REPOSITORY).to(LinkCardRepository);
  container.bind<IOgImageRenderer>(TOKENS.OG_IMAGE_RENDERER).to(OgImageRenderer);
  container.bind<IOgImageCache>(TOKENS.OG_IMAGE_CACHE).to(OgImageCache);

  // Usecase
  container.bind<ICareerInteractor>(TOKENS.CAREER_INTERACTOR).to(CareerInteractor);
  container.bind<ITagInteractor>(TOKENS.TAG_INTERACTOR).to(TagInteractor);
  container.bind<IBlogInteractor>(TOKENS.BLOG_INTERACTOR).to(BlogInteractor);
  container.bind<IMediaInteractor>(TOKENS.MEDIA_INTERACTOR).to(MediaInteractor);
  container.bind<IHealthInteractor>(TOKENS.HEALTH_INTERACTOR).to(HealthInteractor);
  container.bind<ILinkCardInteractor>(TOKENS.LINK_CARD_INTERACTOR).to(LinkCardInteractor);
  container.bind<IOgImageInteractor>(TOKENS.OG_IMAGE_INTERACTOR).to(OgImageInteractor);

  // Controller
  container.bind<CareerController>(TOKENS.CAREER_CONTROLLER).to(CareerController);
  container.bind<TagController>(TOKENS.TAG_CONTROLLER).to(TagController);
  container.bind<BlogController>(TOKENS.BLOG_CONTROLLER).to(BlogController);
  container.bind<MediaController>(TOKENS.MEDIA_CONTROLLER).to(MediaController);
  container.bind<HealthController>(TOKENS.HEALTH_CONTROLLER).to(HealthController);
  container.bind<LinkCardController>(TOKENS.LINK_CARD_CONTROLLER).to(LinkCardController);
  container.bind<OgImageController>(TOKENS.OG_IMAGE_CONTROLLER).to(OgImageController);

  return container;
};
