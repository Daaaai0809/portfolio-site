import { ok, type Result } from "@portfolio/schema";
import type { Career as CareerOutput } from "@portfolio/web/rpc";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../../di/tokens";
import { Career, type CareerContent } from "../../../domain/career/career";
import type { ICareerRepository } from "../../../domain/career/careerRepository";
import { type AdminServiceStub, callAdminService } from "../adminService";

// NOTE: Infra の Input / Output (AdminService の入出力)。Infra の外へは出さず、Domain の型に変換して返す
type CareerRecord = CareerOutput;

const toCareer = (record: CareerRecord): Career =>
  new Career({
    id: record.id,
    iconKey: record.iconKey,
    iconUrl: record.iconUrl,
    organization: record.organization,
    department: record.department,
    summary: record.summary,
    startDate: record.startDate,
    endDate: record.endDate,
    sortOrder: record.sortOrder,
    createdAt: new Date(record.createdAt),
    updatedAt: new Date(record.updatedAt),
  });

const mapResult = <T, U>(result: Result<T>, fn: (data: T) => U): Result<U> =>
  result.ok ? ok(fn(result.data)) : result;

/** web Worker の AdminService (RPC) を通して保存する経歴 */
@injectable()
export class CareerRepository implements ICareerRepository {
  constructor(@inject(TOKENS.PORTFOLIO_WEB) private readonly web: AdminServiceStub) {}

  async findAll(): Promise<Result<Career[]>> {
    const result = await callAdminService(() => this.web.listCareers());
    return mapResult(result, (records) => records.map(toCareer));
  }

  async findById(id: string): Promise<Result<Career>> {
    return mapResult(await callAdminService(() => this.web.getCareer(id)), toCareer);
  }

  async create(content: CareerContent): Promise<Result<Career>> {
    return mapResult(await callAdminService(() => this.web.createCareer(content)), toCareer);
  }

  async update(career: Career): Promise<Result<Career>> {
    const result = await callAdminService(() => this.web.updateCareer(career.id, career.content));
    return mapResult(result, toCareer);
  }

  async delete(id: string): Promise<Result<null>> {
    return callAdminService(() => this.web.deleteCareer(id));
  }

  async reorder(ids: string[]): Promise<Result<Career[]>> {
    const result = await callAdminService(() => this.web.reorderCareers(ids));
    return mapResult(result, (records) => records.map(toCareer));
  }
}
