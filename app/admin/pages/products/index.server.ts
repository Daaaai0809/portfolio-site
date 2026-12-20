import { defineHandler, defineHead, type InferProps } from "void";
import { parseListQuery } from "../../src/controller/product/productParams";
import { productController, technologyController } from "../../src/di/container";

export const loader = defineHandler(async (c) => {
  const params = new URL(c.req.url).searchParams;
  const [products, technologies] = await Promise.all([
    productController(c.env).list(params),
    technologyController(c.env).list(),
  ]);
  return { products, technologies, query: parseListQuery(params) };
});

export const head = defineHead(() => ({ title: "Product | Portfolio Admin" }));

export type Props = InferProps<typeof loader>;
