import { ok, type ImageUploadInput, type Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../../di/tokens";
import type { IStorage, StoredFile } from "../../../domain/storage/storage";
import { type AdminServiceStub, callAdminService } from "../adminService";

/** web Worker の AdminService (RPC) を通して保存するファイル */
@injectable()
export class FileStorage implements IStorage {
  constructor(@inject(TOKENS.PORTFOLIO_WEB) private readonly web: AdminServiceStub) {}

  async save(file: StoredFile): Promise<Result<{ key: string; url: string }>> {
    // NOTE: Content-Type の検証は web (AdminService) で行う
    const input = { ...file } as ImageUploadInput;
    const result = await callAdminService(() => this.web.uploadImage(input));
    return result.ok ? ok({ key: result.data.key, url: result.data.url }) : result;
  }

  async delete(key: string): Promise<Result<null>> {
    return callAdminService(() => this.web.deleteImage(key));
  }
}
