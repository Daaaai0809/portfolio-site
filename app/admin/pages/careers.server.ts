import { defineHandler, defineHead, type InferProps } from "void";
import { careerController } from "../src/di/container";

export const loader = defineHandler(async (c) => {
  const careers = await careerController(c.env).list();
  return { careers };
});

export const head = defineHead(() => ({ title: "経歴 | Portfolio Admin" }));

export type Props = InferProps<typeof loader>;
