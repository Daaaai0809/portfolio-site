import "reflect-metadata";
import { Container } from "inversify";
import type { Audience } from "../controller/baseController";
import { BlogController } from "../controller/blog/blogController";
import { CareerController } from "../controller/career/careerController";
import { TagController } from "../controller/tag/tagController";
import type { IBlogRepository } from "../domain/blog/blogRepository";
import type { ICareerRepository } from "../domain/career/careerRepository";
import type { ILinkCardRepository } from "../domain/linkCard/linkCardRepository";
import type { IStorage } from "../domain/storage/storage";
import type { ITagRepository } from "../domain/tag/tagRepository";
import type { AdminServiceStub } from "../infra/portfolioWeb/adminService";
import { BlogRepository } from "../infra/portfolioWeb/blog/blogRepository";
import { CareerRepository } from "../infra/portfolioWeb/career/careerRepository";
import { LinkCardRepository } from "../infra/portfolioWeb/linkCard/linkCardRepository";
import { FileStorage } from "../infra/portfolioWeb/storage/fileStorage";
import { TagRepository } from "../infra/portfolioWeb/tag/tagRepository";
import { BlogInteractor, type IBlogInteractor } from "../usecase/blog/blogInteractor";
import { CareerInteractor, type ICareerInteractor } from "../usecase/career/careerInteractor";
import { type ITagInteractor, TagInteractor } from "../usecase/tag/tagInteractor";
import { TOKENS } from "./tokens";

/**
 * リクエストごとの DI コンテナを作る
 * NOTE: Workers の binding (env) はリクエストの処理中にしか受け取れないため、コンテナもリクエストごとに作る
 */
/** DI コンテナが使う binding (web の AdminService への Service Binding) */
export type AdminBindings = { PORTFOLIO_WEB: AdminServiceStub };

export const createContainer = (env: AdminBindings, audience: Audience = "admin"): Container => {
  const container = new Container({ defaultScope: "Singleton" });

  container.bind<Audience>(TOKENS.AUDIENCE).toConstantValue(audience);
  container.bind<AdminServiceStub>(TOKENS.PORTFOLIO_WEB).toConstantValue(env.PORTFOLIO_WEB);

  // Infra
  container.bind<ICareerRepository>(TOKENS.CAREER_REPOSITORY).to(CareerRepository);
  container.bind<IStorage>(TOKENS.STORAGE).to(FileStorage);
  container.bind<ITagRepository>(TOKENS.TAG_REPOSITORY).to(TagRepository);
  container.bind<IBlogRepository>(TOKENS.BLOG_REPOSITORY).to(BlogRepository);
  container.bind<ILinkCardRepository>(TOKENS.LINK_CARD_REPOSITORY).to(LinkCardRepository);

  // Usecase
  container.bind<ICareerInteractor>(TOKENS.CAREER_INTERACTOR).to(CareerInteractor);
  container.bind<ITagInteractor>(TOKENS.TAG_INTERACTOR).to(TagInteractor);
  container.bind<IBlogInteractor>(TOKENS.BLOG_INTERACTOR).to(BlogInteractor);

  // Controller
  container.bind<CareerController>(TOKENS.CAREER_CONTROLLER).to(CareerController);
  container.bind<TagController>(TOKENS.TAG_CONTROLLER).to(TagController);
  container.bind<BlogController>(TOKENS.BLOG_CONTROLLER).to(BlogController);

  return container;
};

/** 経歴の Controller */
export const careerController = (env: AdminBindings): CareerController =>
  createContainer(env).get<CareerController>(TOKENS.CAREER_CONTROLLER);

/** タグの Controller */
export const tagController = (env: AdminBindings): TagController =>
  createContainer(env).get<TagController>(TOKENS.TAG_CONTROLLER);

/** ブログの Controller */
export const blogController = (env: AdminBindings): BlogController =>
  createContainer(env).get<BlogController>(TOKENS.BLOG_CONTROLLER);
