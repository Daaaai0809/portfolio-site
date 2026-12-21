import "reflect-metadata";
import { Container } from "inversify";
import { AuthController } from "../controller/auth/authController";
import { BlogController } from "../controller/blog/blogController";
import { CareerController } from "../controller/career/careerController";
import { HealthController } from "../controller/health/healthController";
import { ProductController } from "../controller/product/productController";
import { ProfileOrgController } from "../controller/profileOrg/profileOrgController";
import { TagController } from "../controller/tag/tagController";
import { TechnologyController } from "../controller/technology/technologyController";
import type { IAuthenticator } from "../domain/auth/authenticator";
import type { IBlogRepository } from "../domain/blog/blogRepository";
import type { ICareerRepository } from "../domain/career/careerRepository";
import type { IHealthRepository } from "../domain/health/healthRepository";
import type { ILinkCardRepository } from "../domain/linkCard/linkCardRepository";
import type { IProductRepository } from "../domain/product/productRepository";
import type { IProfileOrgRepository } from "../domain/profileOrg/profileOrgRepository";
import type { IStorage } from "../domain/storage/storage";
import type { ITagRepository } from "../domain/tag/tagRepository";
import type { ITechnologyRepository } from "../domain/technology/technologyRepository";
import {
  type AccessConfig,
  type AccessEnv,
  readAccessConfig,
} from "../infra/cloudflareAccess/auth/accessConfig";
import { AccessAuthenticator } from "../infra/cloudflareAccess/auth/authenticator";
import { type GithubEnv, readGithubToken } from "../infra/github/githubConfig";
import type { AdminServiceStub } from "../infra/portfolioWeb/adminService";
import { BlogRepository } from "../infra/portfolioWeb/blog/blogRepository";
import { CareerRepository } from "../infra/portfolioWeb/career/careerRepository";
import { HealthRepository } from "../infra/portfolioWeb/health/healthRepository";
import { LinkCardRepository } from "../infra/portfolioWeb/linkCard/linkCardRepository";
import { ProductRepository } from "../infra/portfolioWeb/product/productRepository";
import { ProfileOrgRepository } from "../infra/portfolioWeb/profileOrg/profileOrgRepository";
import { FileStorage } from "../infra/portfolioWeb/storage/fileStorage";
import { TagRepository } from "../infra/portfolioWeb/tag/tagRepository";
import { TechnologyRepository } from "../infra/portfolioWeb/technology/technologyRepository";
import { AuthInteractor, type IAuthInteractor } from "../usecase/auth";
import { BlogInteractor, type IBlogInteractor } from "../usecase/blog";
import { CareerInteractor, type ICareerInteractor } from "../usecase/career";
import { HealthInteractor, type IHealthInteractor } from "../usecase/health";
import { type IProductInteractor, ProductInteractor } from "../usecase/product";
import { type IProfileOrgInteractor, ProfileOrgInteractor } from "../usecase/profileOrg";
import { type ITagInteractor, TagInteractor } from "../usecase/tag";
import { type ITechnologyInteractor, TechnologyInteractor } from "../usecase/technology";
import { TOKENS } from "./tokens";

/** DI コンテナが使う binding (web の AdminService への Service Binding と、Access の検証の worker.vars・secret) */
export type AdminBindings = { PORTFOLIO_WEB: AdminServiceStub } & AccessEnv & GithubEnv;

/**
 * リクエストごとの DI コンテナを作る
 * NOTE: Workers の binding (env) はリクエストの処理中にしか受け取れないため、コンテナもリクエストごとに作る
 */
export const createContainer = (env: AdminBindings): Container => {
  const container = new Container({ defaultScope: "Singleton" });

  container.bind<AdminServiceStub>(TOKENS.PORTFOLIO_WEB).toConstantValue(env.PORTFOLIO_WEB);
  // NOTE: Access の設定は認証で使うときにだけ読む (設定漏れは例外にし、検証せずに通さない)
  container.bind<AccessConfig>(TOKENS.ACCESS_CONFIG).toDynamicValue(() => readAccessConfig(env));
  container
    .bind<string>(TOKENS.ALLOWED_LOGIN)
    .toDynamicValue(
      (context) => context.get<AccessConfig>(TOKENS.ACCESS_CONFIG).allowedGithubLogin,
    );
  // NOTE: GitHub のトークンも認証で使うときにだけ読む (未設定は例外にし、未認証では呼ばない)
  container.bind<string>(TOKENS.GITHUB_TOKEN).toDynamicValue(() => readGithubToken(env));

  // Infra
  container.bind<ICareerRepository>(TOKENS.CAREER_REPOSITORY).to(CareerRepository);
  container.bind<IStorage>(TOKENS.STORAGE).to(FileStorage);
  container.bind<IProfileOrgRepository>(TOKENS.PROFILE_ORG_REPOSITORY).to(ProfileOrgRepository);
  container.bind<ITagRepository>(TOKENS.TAG_REPOSITORY).to(TagRepository);
  container.bind<ITechnologyRepository>(TOKENS.TECHNOLOGY_REPOSITORY).to(TechnologyRepository);
  container.bind<IBlogRepository>(TOKENS.BLOG_REPOSITORY).to(BlogRepository);
  container.bind<IProductRepository>(TOKENS.PRODUCT_REPOSITORY).to(ProductRepository);
  container.bind<ILinkCardRepository>(TOKENS.LINK_CARD_REPOSITORY).to(LinkCardRepository);
  container.bind<IHealthRepository>(TOKENS.HEALTH_REPOSITORY).to(HealthRepository);
  container.bind<IAuthenticator>(TOKENS.AUTHENTICATOR).to(AccessAuthenticator);

  // Usecase
  container.bind<ICareerInteractor>(TOKENS.CAREER_INTERACTOR).to(CareerInteractor);
  container.bind<IProfileOrgInteractor>(TOKENS.PROFILE_ORG_INTERACTOR).to(ProfileOrgInteractor);
  container.bind<ITagInteractor>(TOKENS.TAG_INTERACTOR).to(TagInteractor);
  container.bind<ITechnologyInteractor>(TOKENS.TECHNOLOGY_INTERACTOR).to(TechnologyInteractor);
  container.bind<IBlogInteractor>(TOKENS.BLOG_INTERACTOR).to(BlogInteractor);
  container.bind<IProductInteractor>(TOKENS.PRODUCT_INTERACTOR).to(ProductInteractor);
  container.bind<IHealthInteractor>(TOKENS.HEALTH_INTERACTOR).to(HealthInteractor);
  container.bind<IAuthInteractor>(TOKENS.AUTH_INTERACTOR).to(AuthInteractor);

  // Controller
  container.bind<CareerController>(TOKENS.CAREER_CONTROLLER).to(CareerController);
  container.bind<ProfileOrgController>(TOKENS.PROFILE_ORG_CONTROLLER).to(ProfileOrgController);
  container.bind<TagController>(TOKENS.TAG_CONTROLLER).to(TagController);
  container.bind<TechnologyController>(TOKENS.TECHNOLOGY_CONTROLLER).to(TechnologyController);
  container.bind<BlogController>(TOKENS.BLOG_CONTROLLER).to(BlogController);
  container.bind<ProductController>(TOKENS.PRODUCT_CONTROLLER).to(ProductController);
  container.bind<HealthController>(TOKENS.HEALTH_CONTROLLER).to(HealthController);
  container.bind<AuthController>(TOKENS.AUTH_CONTROLLER).to(AuthController);

  return container;
};

/** 経歴の Controller */
export const careerController = (env: AdminBindings): CareerController =>
  createContainer(env).get<CareerController>(TOKENS.CAREER_CONTROLLER);

/** タグの Controller */
export const tagController = (env: AdminBindings): TagController =>
  createContainer(env).get<TagController>(TOKENS.TAG_CONTROLLER);

/** 使用技術の Controller */
export const technologyController = (env: AdminBindings): TechnologyController =>
  createContainer(env).get<TechnologyController>(TOKENS.TECHNOLOGY_CONTROLLER);

/** ブログの Controller */
export const blogController = (env: AdminBindings): BlogController =>
  createContainer(env).get<BlogController>(TOKENS.BLOG_CONTROLLER);

/** Product の Controller */
export const productController = (env: AdminBindings): ProductController =>
  createContainer(env).get<ProductController>(TOKENS.PRODUCT_CONTROLLER);

/** 現在の所属 (公開サイトの Home の About) の Controller */
export const profileOrgController = (env: AdminBindings): ProfileOrgController =>
  createContainer(env).get<ProfileOrgController>(TOKENS.PROFILE_ORG_CONTROLLER);

/** web Worker との疎通確認の Controller */
export const healthController = (env: AdminBindings): HealthController =>
  createContainer(env).get<HealthController>(TOKENS.HEALTH_CONTROLLER);

/** ログインの確認 (Access の JWT の検証) の Controller */
export const authController = (env: AdminBindings): AuthController =>
  createContainer(env).get<AuthController>(TOKENS.AUTH_CONTROLLER);
