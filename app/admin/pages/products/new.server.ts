import { defineHandler, defineHead, type InferProps } from "void";
import { technologyController } from "../../src/di/container";

export const loader = defineHandler(async (c) => {
  const technologies = await technologyController(c.env).list();
  return { technologies };
});

export const head = defineHead(() => ({ title: "Product を追加 | Portfolio Admin" }));

export type Props = InferProps<typeof loader>;
