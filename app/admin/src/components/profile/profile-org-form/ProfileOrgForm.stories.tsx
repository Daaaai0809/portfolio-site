import { appError, err, ok } from "@portfolio/schema";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { IProfileOrgApiClient } from "../../../repositories/profileOrg/profileOrgApiClient";
import { ProfileOrgForm } from "./profile-org-form";

const wait = () => new Promise((resolve) => setTimeout(resolve, 400));

/** メモリ上のモック。fail なら通信の失敗を返す */
const createMockApi = (fail = false): IProfileOrgApiClient => ({
  update: async ({ currentOrg }) => {
    await wait();
    if (fail) return err(appError("INTERNAL_ERROR", "通信に失敗しました"));
    const value = currentOrg.trim();
    if (value.length > 100) {
      return err(
        appError("VALIDATION_ERROR", "入力に誤りがあります", {
          currentOrg: ["所属は 100 文字以内で入力してください"],
        }),
      );
    }
    return ok({ currentOrg: value, updatedAt: new Date().toISOString() });
  },
});

/**
 * 現在の所属の編集 (admin の Home。pages/index.tsx から使う)
 *
 * - 公開サイトの Home の About に表示する所属を編集する
 * - 空で保存すると公開サイトには表示しない
 * - 変更がなければ保存できない。「元に戻す」で保存済みの値に戻す
 * - story では保存先をメモリ上のモックにしている (少し待ってから結果を返す)
 */
const meta = {
  title: "Profile/ProfileOrgForm",
  component: ProfileOrgForm,
} satisfies Meta<typeof ProfileOrgForm>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 所属が登録済み */
export const Default: Story = {
  args: {
    initialProfileOrg: {
      currentOrg: "埼玉大学大学院 理工学研究科 数理電子情報専攻 M2",
      updatedAt: "2026-12-21T00:00:00.000Z",
    },
    api: createMockApi(),
  },
};

/** 所属が未登録 */
export const Empty: Story = {
  args: { initialProfileOrg: { currentOrg: "", updatedAt: null }, api: createMockApi() },
};

/** 保存に失敗する (通信の失敗)。トーストで知らせる */
export const Failure: Story = {
  args: { ...Default.args, api: createMockApi(true) },
};
