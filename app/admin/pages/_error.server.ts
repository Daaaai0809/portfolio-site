import { defineHead } from "void";
import type { ErrorPageProps } from "void/pages";
import { errorTitle } from "../src/lib/error-title";

export const head = defineHead<ErrorPageProps>((_c, { error }) => ({
  title: errorTitle(error.status),
}));
