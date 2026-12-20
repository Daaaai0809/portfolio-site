import type { CareerInput, CareerReorderInput } from "@portfolio/schema";

/** 経歴の作成・編集の入力。編集はすべての項目を置き換える */
export type CareerContentInput = CareerInput;

/** 並べ替えの入力。表示順に並べたすべての経歴の ID */
export type CareerReorderIdsInput = CareerReorderInput;
