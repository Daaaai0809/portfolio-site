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
import { ProfileOrgController } from "../controller/profileOrg/profileOrgController";
import { TagController } from "../controller/tag/tagController";
import { ProductController } from "../controller/product/productController";
import { TechnologyController } from "../controller/technology/technologyController";
import type { IAiClient } from "../domain/ai/aiClient";
import type { BlogSummarySource } from "../domain/blog/blog";
import type { IBlogRepository } from "../domain/blog/blogRepository";
import type { ICareerRepository } from "../domain/career/careerRepository";
import type { IHealthRepository } from "../domain/health/healthRepository";
import type { ILinkCardRepository } from "../domain/linkCard/linkCardRepository";
import type { IMediaReferenceRepository } from "../domain/media/mediaReferenceRepository";
import type { IOgImageCache } from "../domain/ogImage/ogImageCache";
import type { IOgImageRenderer } from "../domain/ogImage/ogImageRenderer";
import type { IProductRepository } from "../domain/product/productRepository";
import type { IProfileOrgRepository } from "../domain/profileOrg/profileOrgRepository";
import type { IStorage } from "../domain/storage/storage";
import type { ITagRepository } from "../domain/tag/tagRepository";
import type { ITechnologyRepository } from "../domain/technology/technologyRepository";
import { OgImageCache } from "../infra/cache/ogImage/ogImageCache";
import { BlogRepository } from "../infra/d1/blog/blogRepository";
import { CareerRepository } from "../infra/d1/career/careerRepository";
import { HealthRepository } from "../infra/d1/health/healthRepository";
import { MediaReferenceRepository } from "../infra/d1/media/mediaReferenceRepository";
import { ProductRepository } from "../infra/d1/product/productRepository";
import { ProfileOrgRepository } from "../infra/d1/profileOrg/profileOrgRepository";
import { TagRepository } from "../infra/d1/tag/tagRepository";
import { TechnologyRepository } from "../infra/d1/technology/technologyRepository";
import { OgImageRenderer } from "../infra/og/ogImage/ogImageRenderer";
import { LinkCardRepository } from "../infra/ogp/linkCard/linkCardRepository";
import { ObjectStorage } from "../infra/r2/storage/objectStorage";
import { type AiRunner, BlogSummarizer } from "../infra/workersAi/blog/blogSummarizer";
import { createDb, type Database } from "../infra/d1/db";
import { BlogInteractor, type IBlogInteractor } from "../usecase/blog";
import { CareerInteractor, type ICareerInteractor } from "../usecase/career";
import { HealthInteractor, type IHealthInteractor } from "../usecase/health";
import { type ILinkCardInteractor, LinkCardInteractor } from "../usecase/linkCard";
import {
  type IMediaInteractor,
  type IUnusedMediaRemover,
  MediaInteractor,
  UnusedMediaRemover,
} from "../usecase/media";
import { type IOgImageInteractor, OgImageInteractor } from "../usecase/ogImage";
import { type IProductInteractor, ProductInteractor } from "../usecase/product";
import { type IProfileOrgInteractor, ProfileOrgInteractor } from "../usecase/profileOrg";
import { type ITagInteractor, TagInteractor } from "../usecase/tag";
import { type ITechnologyInteractor, TechnologyInteractor } from "../usecase/technology";
import { TOKENS } from "./tokens";

/**
 * リクエストごとの DI コンテナを作る
 * NOTE: Workers の binding (env) はリクエストの処理中にしか受け取れないため、コンテナもリクエストごとに作る
 * @param audience Controller の呼び出し元。公開サイトのルートは "public"、AdminService (RPC) は "admin"、定期実行 (crons/) は "scheduled"
 */
export const createContainer = (env: WebBindings, audience: Audience): Container => {
  const container = new Container({ defaultScope: "Singleton" });

  container.bind<Audience>(TOKENS.AUDIENCE).toConstantValue(audience);

  // Infra が使う外部サービスの binding
  container.bind<Database>(TOKENS.DATABASE).toConstantValue(createDb(env.DB));
  container.bind<R2Bucket>(TOKENS.STORAGE_BUCKET).toConstantValue(env.BUCKET);
  container.bind<string>(TOKENS.ASSETS_BASE_URL).toConstantValue(env.ASSETS_BASE_URL);
  container.bind<AiRunner>(TOKENS.AI).toConstantValue(env.AI);
  container.bind<string>(TOKENS.AI_GATEWAY_ID).toConstantValue(env.AI_GATEWAY_ID);

  // Infra
  container.bind<ICareerRepository>(TOKENS.CAREER_REPOSITORY).to(CareerRepository);
  container.bind<IProfileOrgRepository>(TOKENS.PROFILE_ORG_REPOSITORY).to(ProfileOrgRepository);
  container.bind<ITagRepository>(TOKENS.TAG_REPOSITORY).to(TagRepository);
  container.bind<ITechnologyRepository>(TOKENS.TECHNOLOGY_REPOSITORY).to(TechnologyRepository);
  container.bind<IBlogRepository>(TOKENS.BLOG_REPOSITORY).to(BlogRepository);
  container.bind<IAiClient<BlogSummarySource>>(TOKENS.BLOG_SUMMARIZER).to(BlogSummarizer);
  container.bind<IProductRepository>(TOKENS.PRODUCT_REPOSITORY).to(ProductRepository);
  container
    .bind<IMediaReferenceRepository>(TOKENS.MEDIA_REFERENCE_REPOSITORY)
    .to(MediaReferenceRepository);
  container.bind<IStorage>(TOKENS.STORAGE).to(ObjectStorage);
  container.bind<IHealthRepository>(TOKENS.HEALTH_REPOSITORY).to(HealthRepository);
  container.bind<ILinkCardRepository>(TOKENS.LINK_CARD_REPOSITORY).to(LinkCardRepository);
  container.bind<IOgImageRenderer>(TOKENS.OG_IMAGE_RENDERER).to(OgImageRenderer);
  container.bind<IOgImageCache>(TOKENS.OG_IMAGE_CACHE).to(OgImageCache);

  // Usecase
  container.bind<ICareerInteractor>(TOKENS.CAREER_INTERACTOR).to(CareerInteractor);
  container.bind<IProfileOrgInteractor>(TOKENS.PROFILE_ORG_INTERACTOR).to(ProfileOrgInteractor);
  container.bind<ITagInteractor>(TOKENS.TAG_INTERACTOR).to(TagInteractor);
  container.bind<ITechnologyInteractor>(TOKENS.TECHNOLOGY_INTERACTOR).to(TechnologyInteractor);
  container.bind<IBlogInteractor>(TOKENS.BLOG_INTERACTOR).to(BlogInteractor);
  container.bind<IProductInteractor>(TOKENS.PRODUCT_INTERACTOR).to(ProductInteractor);
  container.bind<IUnusedMediaRemover>(TOKENS.UNUSED_MEDIA_REMOVER).to(UnusedMediaRemover);
  container.bind<IMediaInteractor>(TOKENS.MEDIA_INTERACTOR).to(MediaInteractor);
  container.bind<IHealthInteractor>(TOKENS.HEALTH_INTERACTOR).to(HealthInteractor);
  container.bind<ILinkCardInteractor>(TOKENS.LINK_CARD_INTERACTOR).to(LinkCardInteractor);
  container.bind<IOgImageInteractor>(TOKENS.OG_IMAGE_INTERACTOR).to(OgImageInteractor);

  // Controller
  container.bind<CareerController>(TOKENS.CAREER_CONTROLLER).to(CareerController);
  container.bind<ProfileOrgController>(TOKENS.PROFILE_ORG_CONTROLLER).to(ProfileOrgController);
  container.bind<TagController>(TOKENS.TAG_CONTROLLER).to(TagController);
  container.bind<TechnologyController>(TOKENS.TECHNOLOGY_CONTROLLER).to(TechnologyController);
  container.bind<BlogController>(TOKENS.BLOG_CONTROLLER).to(BlogController);
  container.bind<ProductController>(TOKENS.PRODUCT_CONTROLLER).to(ProductController);
  container.bind<MediaController>(TOKENS.MEDIA_CONTROLLER).to(MediaController);
  container.bind<HealthController>(TOKENS.HEALTH_CONTROLLER).to(HealthController);
  container.bind<LinkCardController>(TOKENS.LINK_CARD_CONTROLLER).to(LinkCardController);
  container.bind<OgImageController>(TOKENS.OG_IMAGE_CONTROLLER).to(OgImageController);

  return container;
};
