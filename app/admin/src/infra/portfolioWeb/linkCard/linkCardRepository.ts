import type { LinkCards, Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../../di/tokens";
import type { ILinkCardRepository } from "../../../domain/linkCard/linkCardRepository";
import { type AdminServiceStub, callAdminService } from "../adminService";

/** web Worker の AdminService (RPC) で取得するリンクカードの OGP (web 側でキャッシュする) */
@injectable()
export class LinkCardRepository implements ILinkCardRepository {
  constructor(@inject(TOKENS.PORTFOLIO_WEB) private readonly web: AdminServiceStub) {}

  async findByUrls(urls: string[]): Promise<Result<LinkCards>> {
    return callAdminService(() => this.web.getLinkCards(urls));
  }
}
