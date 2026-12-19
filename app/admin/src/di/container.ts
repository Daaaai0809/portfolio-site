import "reflect-metadata";
import { Container } from "inversify";
import type { Audience } from "../controller/baseController";
import { CareerController } from "../controller/career/careerController";
import { TagController } from "../controller/tag/tagController";
import type { ICareerRepository } from "../domain/career/careerRepository";
import type { IStorage } from "../domain/storage/storage";
import type { ITagRepository } from "../domain/tag/tagRepository";
import type { AdminServiceStub } from "../infra/portfolioWeb/adminService";
import { CareerRepository } from "../infra/portfolioWeb/career/careerRepository";
import { FileStorage } from "../infra/portfolioWeb/storage/fileStorage";
import { TagRepository } from "../infra/portfolioWeb/tag/tagRepository";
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

  // Usecase
  container.bind<ICareerInteractor>(TOKENS.CAREER_INTERACTOR).to(CareerInteractor);
  container.bind<ITagInteractor>(TOKENS.TAG_INTERACTOR).to(TagInteractor);

  // Controller
  container.bind<CareerController>(TOKENS.CAREER_CONTROLLER).to(CareerController);
  container.bind<TagController>(TOKENS.TAG_CONTROLLER).to(TagController);

  return container;
};

/** 経歴の Controller */
export const careerController = (env: AdminBindings): CareerController =>
  createContainer(env).get<CareerController>(TOKENS.CAREER_CONTROLLER);

/** タグの Controller */
export const tagController = (env: AdminBindings): TagController =>
  createContainer(env).get<TagController>(TOKENS.TAG_CONTROLLER);
