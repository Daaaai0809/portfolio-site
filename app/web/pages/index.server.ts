import { defineHandler, defineHead, type InferProps } from "void";
import type { CareerTimelineItem } from "../src/components/career/career-timeline/career-timeline";
import type { CareerController } from "../src/controller/career/careerController";
import { createContainer } from "../src/di/container";
import { TOKENS } from "../src/di/tokens";
import { PROFILE } from "../src/lib/profile";

export const loader = defineHandler(async (c) => {
  const careers = await createContainer(c.env, "public")
    .get<CareerController>(TOKENS.CAREER_CONTROLLER)
    .list();
  return {
    // NOTE: 取得に失敗したときは null にし、経歴のセクションにだけメッセージを出す (ページ全体はエラーにしない)。
    //       island (CareerTimeline) の props にするため、表示に使う項目だけのプレーンな値にする (Date を含めない)
    careers: careers.ok
      ? careers.data.map(
          ({ id, iconUrl, organization, department, summary, startDate, endDate }) =>
            ({
              id,
              iconUrl,
              organization,
              department,
              summary,
              startDate,
              endDate,
            }) satisfies CareerTimelineItem,
        )
      : null,
  };
});

export type Props = InferProps<typeof loader>;

export const head = defineHead(() => ({ title: PROFILE.name }));
