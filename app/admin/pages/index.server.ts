import { defineHandler, defineHead, type InferProps } from "void";
import { healthController, profileOrgController } from "../src/di/container";

export const loader = defineHandler(async (c) => {
  const [health, profileOrg] = await Promise.all([
    healthController(c.env).check(),
    profileOrgController(c.env).get(),
  ]);
  return { health, profileOrg };
});

export const head = defineHead(() => ({ title: "Admin" }));

export type Props = InferProps<typeof loader>;
