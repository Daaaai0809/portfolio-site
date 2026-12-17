import "reflect-metadata";
import { Container } from "inversify";
import type { WebBindings } from "../bindings";
import { CareerController } from "../controller/career/careerController";
import type { ICareerRepository } from "../domain/career/careerRepository";
import type { IImageStorage } from "../domain/image/imageStorage";
import { CareerRepository } from "../infra/d1/career/careerRepository";
import { ImageStorage } from "../infra/r2/image/imageStorage";
import { createDb, type Database } from "../lib/db";
import { CareerInteractor, type ICareerInteractor } from "../usecase/career/careerInteractor";
import { TOKENS } from "./tokens";

/**
 * リクエストごとの DI コンテナを作る
 * NOTE: Workers の binding (env) はリクエストの処理中にしか受け取れないため、コンテナもリクエストごとに作る
 */
export const createContainer = (env: WebBindings): Container => {
  const container = new Container({ defaultScope: "Singleton" });

  // Infra が使う外部サービスの binding
  container.bind<Database>(TOKENS.DATABASE).toConstantValue(createDb(env.DB));
  container.bind<R2Bucket>(TOKENS.IMAGE_BUCKET).toConstantValue(env.BUCKET);
  container.bind<string>(TOKENS.ASSETS_BASE_URL).toConstantValue(env.ASSETS_BASE_URL);

  // Infra
  container.bind<ICareerRepository>(TOKENS.CAREER_REPOSITORY).to(CareerRepository);
  container.bind<IImageStorage>(TOKENS.IMAGE_STORAGE).to(ImageStorage);

  // Usecase
  container.bind<ICareerInteractor>(TOKENS.CAREER_INTERACTOR).to(CareerInteractor);

  // Controller
  container.bind<CareerController>(TOKENS.CAREER_CONTROLLER).to(CareerController);

  return container;
};
