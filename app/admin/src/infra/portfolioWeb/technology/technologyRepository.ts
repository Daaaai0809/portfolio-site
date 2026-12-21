import { ok, type Result } from "@portfolio/schema";
import type {
  Technology as TechnologyOutput,
  TechnologyWithProductCount,
} from "@portfolio/web/rpc";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../../di/tokens";
import { Technology, type TechnologyContent } from "../../../domain/technology/technology";
import type { ITechnologyRepository } from "../../../domain/technology/technologyRepository";
import { type AdminServiceStub, callAdminService } from "../adminService";

// NOTE: Infra の Input / Output (AdminService の入出力)。Infra の外へは出さず、Domain の型に変換して返す
type TechnologyRecord = TechnologyOutput;
type TechnologyWithProductCountRecord = TechnologyWithProductCount;
type TechnologyRecordInput = { name: string; iconKey: string | null };

const toTechnology = (record: TechnologyRecord, productCount: number): Technology =>
  new Technology({
    id: record.id,
    name: record.name,
    iconKey: record.iconKey,
    iconUrl: record.iconUrl,
    productCount,
    createdAt: new Date(record.createdAt),
    updatedAt: new Date(record.updatedAt),
  });

const toTechnologyWithCount = (record: TechnologyWithProductCountRecord): Technology =>
  toTechnology(record, record.productCount);

const toRecordInput = (content: TechnologyContent): TechnologyRecordInput => ({
  name: content.name,
  iconKey: content.iconKey,
});

const mapResult = <T, U>(result: Result<T>, fn: (data: T) => U): Result<U> =>
  result.ok ? ok(fn(result.data)) : result;

/** web Worker の AdminService (RPC) を通して保存する使用技術 */
@injectable()
export class TechnologyRepository implements ITechnologyRepository {
  constructor(@inject(TOKENS.PORTFOLIO_WEB) private readonly web: AdminServiceStub) {}

  async findAll(): Promise<Result<Technology[]>> {
    const result = await callAdminService(() => this.web.listTechnologies());
    return mapResult(result, (records) => records.map(toTechnologyWithCount));
  }

  async findById(id: string): Promise<Result<Technology>> {
    const result = await callAdminService(() => this.web.getTechnology(id));
    return mapResult(result, toTechnologyWithCount);
  }

  async create(content: TechnologyContent): Promise<Result<Technology>> {
    // NOTE: 作ったばかりの使用技術はどの Product にも紐づいていない
    const result = await callAdminService(() => this.web.createTechnology(toRecordInput(content)));
    return mapResult(result, (record) => toTechnology(record, 0));
  }

  async update(technology: Technology): Promise<Result<Technology>> {
    // NOTE: 技術名・アイコンを変えても Product の件数は変わらないため、保存前の件数を引き継ぐ
    const result = await callAdminService(() =>
      this.web.updateTechnology(technology.id, toRecordInput(technology.content)),
    );
    return mapResult(result, (record) => toTechnology(record, technology.productCount));
  }

  async delete(id: string): Promise<Result<null>> {
    return callAdminService(() => this.web.deleteTechnology(id));
  }
}
