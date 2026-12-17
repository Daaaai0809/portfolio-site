import "reflect-metadata";
import { Container } from "inversify";
import type { WebBindings } from "../bindings";
import type { Audience } from "../controller/baseController";
import { CareerController } from "../controller/career/careerController";
import type { ICareerRepository } from "../domain/career/careerRepository";
import type { IStorage } from "../domain/storage/storage";
import { CareerRepository } from "../infra/d1/career/careerRepository";
import { ObjectStorage } from "../infra/r2/storage/objectStorage";
import { createDb, type Database } from "../lib/db";
import { CareerInteractor, type ICareerInteractor } from "../usecase/career/careerInteractor";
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
  container.bind<IStorage>(TOKENS.STORAGE).to(ObjectStorage);

  // Usecase
  container.bind<ICareerInteractor>(TOKENS.CAREER_INTERACTOR).to(CareerInteractor);

  // Controller
  container.bind<CareerController>(TOKENS.CAREER_CONTROLLER).to(CareerController);

  return container;
};
