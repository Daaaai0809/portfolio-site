import { defineHandler, defineHead, type InferProps } from "void";
import type { ProductCardItem } from "../../src/components/product/product-card/product-card";
import type { TechnologyItem } from "../../src/components/product/technology-list/technology-list";
import type { ProductController } from "../../src/controller/product/productController";
import { parseListQuery, toListQuery } from "../../src/controller/product/productParams";
import type { TechnologyController } from "../../src/controller/technology/technologyController";
import { createContainer } from "../../src/di/container";
import { TOKENS } from "../../src/di/tokens";
import { PROFILE } from "../../src/lib/profile";

const toTechnologyItem = ({ id, name, iconUrl }: TechnologyItem): TechnologyItem => ({
  id,
  name,
  iconUrl,
});

export const loader = defineHandler(async (c) => {
  const params = new URL(c.req.url).searchParams;
  const container = createContainer(c.env, "public");
  const [products, technologies] = await Promise.all([
    container.get<ProductController>(TOKENS.PRODUCT_CONTROLLER).list(toListQuery(params)),
    container.get<TechnologyController>(TOKENS.TECHNOLOGY_CONTROLLER).list(),
  ]);
  const { keyword, technologyIds, page, perPage, sort, order } = parseListQuery(params);
  return {
    query: { keyword, technologyIds, page, perPage, sort, order },
    // NOTE: 取得に失敗したときは null にし、一覧の代わりにメッセージを出す
    products: products.ok
      ? {
          ...products.data,
          items: products.data.items.map(
            ({ id, title, thumbnailUrl, technologies }) =>
              ({
                id,
                title,
                thumbnailUrl,
                technologies: technologies.map(toTechnologyItem),
              }) satisfies ProductCardItem,
          ),
        }
      : null,
    // NOTE: 絞り込みには公開済みの Product で使っている技術だけを出す (選択中の技術は 0 件でも残し、外せるようにする)。
    //       取得に失敗したときは絞り込みを出さない (一覧は表示する)
    technologies: technologies.ok
      ? technologies.data
          .filter(
            (technology) => technology.productCount > 0 || technologyIds.includes(technology.id),
          )
          .map(toTechnologyItem)
      : [],
  };
});

export type Props = InferProps<typeof loader>;

export const head = defineHead(() => ({ title: `Product | ${PROFILE.name}` }));
