import { WorkerEntrypoint } from "cloudflare:workers";
import type { WebBindings } from "../bindings";
import type { BlogController } from "../controller/blog/blogController";
import type { CareerController } from "../controller/career/careerController";
import type { HealthController } from "../controller/health/healthController";
import type { LinkCardController } from "../controller/linkCard/linkCardController";
import type { MediaController } from "../controller/media/mediaController";
import type { ProductController } from "../controller/product/productController";
import type { ProfileOrgController } from "../controller/profileOrg/profileOrgController";
import type { TagController } from "../controller/tag/tagController";
import type { TechnologyController } from "../controller/technology/technologyController";
import { createContainer } from "../di/container";
import { TOKENS } from "../di/tokens";
import type {
  BlogInput,
  BlogListQueryInput,
  CareerInput,
  CareerReorderInput,
  ImageUploadInput,
  MediaUploadInput,
  ProductCreateInput,
  ProductUpdateInput,
  ProductListQueryInput,
  ProductThumbnailUploadInput,
  ProfileOrgInput,
  TagInput,
  TechnologyInput,
} from "@portfolio/schema";

// NOTE: Admin Worker 専用の RPC エントリポイント。Service Binding (PORTFOLIO_WEB) 経由でのみ呼び出され、公開ルートからは到達しない
// 各メソッドは DI コンテナ (audience: "admin") の Controller を呼び出す薄い入り口。例外を投げずに Result を返す
// 機能を追加したら、そのメソッドをここに追加する
export class AdminService extends WorkerEntrypoint<WebBindings> {
  // NOTE: # の private メソッドは RPC として公開されない。WorkerEntrypoint の ctx (ExecutionContext) と名前が衝突しないようにする
  #careers(): CareerController {
    return createContainer(this.env, "admin").get<CareerController>(TOKENS.CAREER_CONTROLLER);
  }

  #profileOrg(): ProfileOrgController {
    return createContainer(this.env, "admin").get<ProfileOrgController>(
      TOKENS.PROFILE_ORG_CONTROLLER,
    );
  }

  #blogs(): BlogController {
    return createContainer(this.env, "admin").get<BlogController>(TOKENS.BLOG_CONTROLLER);
  }

  #tags(): TagController {
    return createContainer(this.env, "admin").get<TagController>(TOKENS.TAG_CONTROLLER);
  }

  #products(): ProductController {
    return createContainer(this.env, "admin").get<ProductController>(TOKENS.PRODUCT_CONTROLLER);
  }

  #technologies(): TechnologyController {
    return createContainer(this.env, "admin").get<TechnologyController>(
      TOKENS.TECHNOLOGY_CONTROLLER,
    );
  }

  #media(): MediaController {
    return createContainer(this.env, "admin").get<MediaController>(TOKENS.MEDIA_CONTROLLER);
  }

  #health(): HealthController {
    return createContainer(this.env, "admin").get<HealthController>(TOKENS.HEALTH_CONTROLLER);
  }

  #linkCards(): LinkCardController {
    return createContainer(this.env, "admin").get<LinkCardController>(TOKENS.LINK_CARD_CONTROLLER);
  }

  /** 疎通確認 (D1 への接続も確認する) */
  async ping() {
    return this.#health().check();
  }

  /** 画像を R2 に保存し、キーと配信 URL を返す */
  async uploadImage(input: ImageUploadInput) {
    return this.#media().uploadImage(input);
  }

  /**
   * Product のサムネイルの画像を R2 に保存し、キーと配信 URL を返す
   * NOTE: Product を作成する前に保存するときは、これから使う ID を指定し、同じ ID を createProduct に渡す
   */
  async uploadProductThumbnail(input: ProductThumbnailUploadInput) {
    return this.#media().uploadProductThumbnail(input);
  }

  /**
   * メディア (画像・動画) を R2 に保存し、キーと配信 URL を返す (ブログの本文に挿入する画像・動画)
   * NOTE: 中身は ReadableStream で受け取る (RPC の 1 回の上限 32 MiB を超える動画も送れるようにする)
   */
  async uploadMedia(input: MediaUploadInput) {
    return this.#media().uploadMedia(input);
  }

  /** R2 から画像を削除する (差し替え・削除時に古い画像を消す) */
  async deleteImage(key: string | null) {
    return this.#media().deleteImage(key);
  }

  /** Markdown のリンクカード (URL だけの行) の OGP を取得する (エディタのプレビュー用) */
  async getLinkCards(urls: string[]) {
    return this.#linkCards().getLinkCards(urls);
  }

  /** 経歴の一覧 (表示順) */
  async listCareers() {
    return this.#careers().list();
  }

  /** 経歴の詳細 */
  async getCareer(id: string) {
    return this.#careers().get(id);
  }

  /** 経歴を作成する (表示順は末尾)。アイコンは先に uploadImage (種別 careers) で保存し、そのキーを渡す */
  async createCareer(input: CareerInput) {
    return this.#careers().create(input);
  }

  /** 経歴を編集する (すべての項目を置き換える)。アイコンを差し替え・削除したら古い画像も R2 から削除する */
  async updateCareer(id: string, input: CareerInput) {
    return this.#careers().update(id, input);
  }

  /** 経歴を物理削除する (アイコンも R2 から削除する) */
  async deleteCareer(id: string) {
    return this.#careers().delete(id);
  }

  /** 経歴を並べ替える。表示順に並べたすべての経歴の ID を渡す */
  async reorderCareers(ids: CareerReorderInput) {
    return this.#careers().reorder(ids);
  }

  /** 現在の所属 (Home の About に表示する)。未登録なら空 */
  async getProfileOrg() {
    return this.#profileOrg().get();
  }

  /** 現在の所属を保存する (未登録なら作成する)。空は未登録と同じ扱い (Home には何も表示しない) */
  async updateProfileOrg(input: ProfileOrgInput) {
    return this.#profileOrg().update(input);
  }

  /** タグの一覧 (タグ名の順) と、タグごとのブログの件数 (下書きを含む) */
  async listTags() {
    return this.#tags().list();
  }

  /** タグの詳細と、紐づくブログの件数 (下書きを含む)。削除の確認に使う */
  async getTag(id: string) {
    return this.#tags().get(id);
  }

  /** タグを作成する。タグ名が重複したら CONFLICT */
  async createTag(input: TagInput) {
    return this.#tags().create(input);
  }

  /** タグ名を変更する。ほかのタグと重複したら CONFLICT */
  async updateTag(id: string, input: TagInput) {
    return this.#tags().update(id, input);
  }

  /** タグを物理削除する (ブログとの紐づけも消える。ブログは残る) */
  async deleteTag(id: string) {
    return this.#tags().delete(id);
  }

  /** 使用技術の一覧 (技術名の順) と、技術ごとの Product の件数 (下書きを含む)。アイコンの URL は解決済み */
  async listTechnologies() {
    return this.#technologies().list();
  }

  /** 使用技術の詳細と、紐づく Product の件数 (下書きを含む)。削除の確認に使う */
  async getTechnology(id: string) {
    return this.#technologies().get(id);
  }

  /** 使用技術を作成する。技術名が重複したら CONFLICT。アイコンは先に uploadImage (種別 technologies) で保存し、そのキーを渡す */
  async createTechnology(input: TechnologyInput) {
    return this.#technologies().create(input);
  }

  /** 使用技術を編集する (すべての項目を置き換える)。アイコンを差し替え・削除したら古い画像も R2 から削除する */
  async updateTechnology(id: string, input: TechnologyInput) {
    return this.#technologies().update(id, input);
  }

  /** 使用技術を物理削除する (Product との紐づけも消える。Product は残る)。アイコンも R2 から削除する */
  async deleteTechnology(id: string) {
    return this.#technologies().delete(id);
  }

  /** Product の一覧 (下書きを含む)。タイトルの部分一致・使用技術の AND・状態・ソート・ページネーション */
  async listProducts(query: ProductListQueryInput = {}) {
    return this.#products().list(query);
  }

  /** Product の詳細 (下書きを含む。閲覧数は増やさない) */
  async getProduct(id: string) {
    return this.#products().get(id);
  }

  /**
   * Product を作成する。公開状態で作るなら作成日時を投稿日にする
   * 使用技術は既存の ID (technologyIds) と新しい技術名 (newTechnologyNames) で指定する。新しい技術名はその場で登録する
   * サムネイルは先に uploadProductThumbnail で保存し、そのときの Product の ID (id) と、表示順に並べたキー (thumbnailKeys) を渡す
   */
  async createProduct(input: ProductCreateInput) {
    return this.#products().create(input);
  }

  /**
   * Product を編集する (すべての項目と使用技術を置き換える)。サムネイルは表示順に並べたキーを渡し、外した画像は R2 からも削除する
   * 登録済みのサムネイルが、確認したもの (registeredThumbnailKeys) から変わっていれば VALIDATION_ERROR を返す
   */
  async updateProduct(id: string, input: ProductUpdateInput) {
    return this.#products().update(id, input);
  }

  /** Product を物理削除する (使用技術との紐づけも消える。使用技術は残る)。サムネイルも R2 から削除する */
  async deleteProduct(id: string) {
    return this.#products().delete(id);
  }

  /** Product のサムネイルを 1 枚削除する (R2 からも削除する) */
  async deleteProductThumbnail(productId: string, thumbnailId: string) {
    return this.#products().deleteThumbnail(productId, thumbnailId);
  }

  /** ブログの一覧 (下書きを含む)。タイトルの部分一致・タグの AND・状態・ソート・ページネーション */
  async listBlogs(query: BlogListQueryInput = {}) {
    return this.#blogs().list(query);
  }

  /** ブログの詳細 (下書きを含む。閲覧数は増やさない) */
  async getBlog(id: string) {
    return this.#blogs().get(id);
  }

  /** ブログの要約を、応答を返した後に生成する (要らなければ何もしない。失敗しても保存の結果には影響しない) */
  #generateBlogSummary(id: string) {
    this.ctx.waitUntil(this.#blogs().generateSummary(id));
  }

  /** ブログを作成する。公開状態で作るなら作成日時を投稿日にする */
  async createBlog(input: BlogInput) {
    const result = await this.#blogs().create(input);
    if (result.ok) this.#generateBlogSummary(result.data.id);
    return result;
  }

  /** ブログを編集する (すべての項目とタグを置き換える)。初めて公開するときはその日時を投稿日にする */
  async updateBlog(id: string, input: BlogInput) {
    const result = await this.#blogs().update(id, input);
    if (result.ok) this.#generateBlogSummary(result.data.id);
    return result;
  }

  /** ブログを物理削除する (タグとの紐づけも消える) */
  async deleteBlog(id: string) {
    return this.#blogs().delete(id);
  }
}

export type { BlogOutput as Blog, BlogSummaryOutput as BlogSummary } from "../usecase/blog";
export type { CareerOutput as Career } from "../usecase/career";
export type {
  ProductOutput as Product,
  ProductSummaryOutput as ProductSummary,
  ProductTechnologyOutput as ProductTechnology,
} from "../usecase/product";
export type { ProfileOrgOutput as ProfileOrg } from "../usecase/profileOrg";
export type { TagOutput as Tag, TagWithBlogCountOutput as TagWithBlogCount } from "../usecase/tag";
export type {
  TechnologyOutput as Technology,
  TechnologyWithProductCountOutput as TechnologyWithProductCount,
} from "../usecase/technology";
export type { HealthOutput as HealthStatus } from "../usecase/health";
export type {
  UploadedImageOutput as UploadedImage,
  UploadedMediaOutput as UploadedMedia,
} from "../usecase/media";
