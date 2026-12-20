import type { TechnologyInput } from "@portfolio/schema";
import type { ProductCountScope } from "../../domain/technology/technologyRepository";

/** 使用技術の作成・編集の入力。編集はすべての項目を置き換える */
export type TechnologyContentInput = TechnologyInput;

/** 一覧で Product の件数をどう数えるか */
export type TechnologyListInput = ProductCountScope;
