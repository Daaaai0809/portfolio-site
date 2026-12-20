import "reflect-metadata";
import { Container } from "inversify";
import type { WebBindings } from "../bindings";
import type { Audience } from "../controller/baseController";
import { BlogController } from "../controller/blog/blogController";
import { CareerController } from "../controller/career/careerController";
import { MediaController } from "../controller/media/mediaController";
import { TagController } from "../controller/tag/tagController";
import type { IBlogRepository } from "../domain/blog/blogRepository";
import type { ICareerRepository } from "../domain/career/careerRepository";
import type { IStorage } from "../domain/storage/storage";
import type { ITagRepository } from "../domain/tag/tagRepository";
import { BlogRepository } from "../infra/d1/blog/blogRepository";
import { CareerRepository } from "../infra/d1/career/careerRepository";
import { TagRepository } from "../infra/d1/tag/tagRepository";
import { ObjectStorage } from "../infra/r2/storage/objectStorage";
import { createDb, type Database } from "../lib/db";
import { BlogInteractor, type IBlogInteractor } from "../usecase/blog/blogInteractor";
import { CareerInteractor, type ICareerInteractor } from "../usecase/career/careerInteractor";
import { type IMediaInteractor, MediaInteractor } from "../usecase/media/mediaInteractor";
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

  // Usecase
  container.bind<ICareerInteractor>(TOKENS.CAREER_INTERACTOR).to(CareerInteractor);
  container.bind<ITagInteractor>(TOKENS.TAG_INTERACTOR).to(TagInteractor);
  container.bind<IBlogInteractor>(TOKENS.BLOG_INTERACTOR).to(BlogInteractor);
  container.bind<IMediaInteractor>(TOKENS.MEDIA_INTERACTOR).to(MediaInteractor);

  // Controller
  container.bind<CareerController>(TOKENS.CAREER_CONTROLLER).to(CareerController);
  container.bind<TagController>(TOKENS.TAG_CONTROLLER).to(TagController);
  container.bind<BlogController>(TOKENS.BLOG_CONTROLLER).to(BlogController);
  container.bind<MediaController>(TOKENS.MEDIA_CONTROLLER).to(MediaController);

  return container;
};
