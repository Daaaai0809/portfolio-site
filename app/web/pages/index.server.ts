import { defineHandler, defineHead, type InferProps } from "void";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler((c) => ({ name: c.req.query("name") ?? "Hono" }));

export const head = defineHead<Props>((_c, { name }) => ({ title: name }));
