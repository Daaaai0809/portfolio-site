import { CareerManager } from "../components/career/career-manager";
import type { CareerOutput } from "../usecase/career/careerInteractor";

/** 経歴の管理 (一覧・並べ替え・作成・編集・削除)。ページの表示時に取得した一覧を受け取る */
export default function CareerManagerIsland({ careers }: { careers: CareerOutput[] }) {
  return <CareerManager initialCareers={careers} />;
}
