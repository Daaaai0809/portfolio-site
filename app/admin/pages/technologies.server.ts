import { defineHandler, defineHead, type InferProps } from "void";
import { technologyController } from "../src/di/container";

export const loader = defineHandler(async (c) => {
  const technologies = await technologyController(c.env).list();
  return { technologies };
});

export const head = defineHead(() => ({ title: "使用技術 | Portfolio Admin" }));

export type Props = InferProps<typeof loader>;
