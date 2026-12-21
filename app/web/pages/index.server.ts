import { defineHead } from "void";
import { PROFILE } from "../src/lib/profile";

export const head = defineHead(() => ({ title: PROFILE.name }));
