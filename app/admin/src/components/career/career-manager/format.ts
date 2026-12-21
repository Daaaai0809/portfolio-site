import type { CareerResponse } from "../../../controller/career/schema";

/** 所属期間の表示 (`YYYY-MM-DD ~ YYYY-MM-DD`、終了日なしは `~ 現在`) */
export const formatPeriod = ({
  startDate,
  endDate,
}: Pick<CareerResponse, "startDate" | "endDate">) => `${startDate} ~ ${endDate ?? "現在"}`;
