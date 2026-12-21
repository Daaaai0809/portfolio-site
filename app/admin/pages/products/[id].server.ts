import { defineHandler, defineHead, type InferProps } from "void";
import { productController, technologyController } from "../../src/di/container";

export const loader = defineHandler(async (c) => {
  const [product, technologies] = await Promise.all([
    productController(c.env).get(c.req.param("id") ?? ""),
    technologyController(c.env).list(),
  ]);
  return { product, technologies };
});

export const head = defineHead(() => ({ title: "Product を編集 | Portfolio Admin" }));

export type Props = InferProps<typeof loader>;
