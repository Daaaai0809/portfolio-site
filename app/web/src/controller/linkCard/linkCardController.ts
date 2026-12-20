import type { Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type {
  ILinkCardInteractor,
  LinkCardsOutput,
  LinkCardUrlsInput,
} from "../../usecase/linkCard/linkCardInteractor";
import { type Audience, BaseController, type Permissions } from "../baseController";

type LinkCardMethod = "getLinkCards";

/** 公開されている OGP を読むだけのため、公開サイト (ブログの本文) と admin (エディタのプレビュー) の両方から呼び出せる */
const PERMISSIONS: Permissions<LinkCardMethod> = {
  getLinkCards: ["public", "admin"],
};

/** リンクカード (OGP) の入り口 */
@injectable()
export class LinkCardController extends BaseController<LinkCardMethod> {
  constructor(
    @inject(TOKENS.LINK_CARD_INTERACTOR) private readonly interactor: ILinkCardInteractor,
    @inject(TOKENS.AUDIENCE) audience: Audience,
  ) {
    super(audience, PERMISSIONS);
  }

  getLinkCards(urls: LinkCardUrlsInput): Promise<Result<LinkCardsOutput>> {
    return this.valid("getLinkCards", () => this.interactor.getLinkCards(urls));
  }
}
