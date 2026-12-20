import type { CareerOutput } from "../../../usecase/career/careerInteractor";

/** 所属期間の表示 (`YYYY-MM-DD ~ YYYY-MM-DD`、終了日なしは `~ 現在`) */
export const formatPeriod = ({ startDate, endDate }: Pick<CareerOutput, "startDate" | "endDate">) =>
  `${startDate} ~ ${endDate ?? "現在"}`;
