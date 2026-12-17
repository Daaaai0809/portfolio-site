import type { Meta, StoryObj } from "@storybook/html-vite";
import { renderJsx } from "../../render";
import { Button } from "../button";
import { toast } from "./toast-store";
import { Toaster } from "./toaster";
import * as s from "./toast.stories.css";

/**
 * トースト (@portfolio/ui/components の toast / Toaster)
 *
 * ボタンで通知を出す。右下に積み重なり、5 秒で消える (danger は消えない)。
 * マウスを乗せている間・フォーカスがある間は止まる。閉じるボタンでも閉じる
 */
const meta = {
  title: "Components/Toast",
} satisfies Meta;

export default meta;
type Story = StoryObj;

let count = 0;

export const Tones: Story = {
  render: () =>
    renderJsx(
      <div class={s.stack}>
        <div class={s.row}>
          <Button variant="secondary" onClick={() => toast.success("保存しました")}>
            success
          </Button>
          <Button variant="secondary" onClick={() => toast.info("新しいバージョンがあります")}>
            info
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              toast.caution("画像のサイズが大きいため、表示に時間がかかる場合があります")
            }
          >
            caution
          </Button>
          <Button
            variant="danger"
            onClick={() =>
              toast.danger("保存できませんでした。時間をおいてもう一度お試しください", {
                title: "エラー",
              })
            }
          >
            danger
          </Button>
        </div>
        <p class={s.note}>danger は自動では消えない。閉じるボタンで閉じる</p>
        <Toaster />
      </div>,
    ),
};

export const WithTitle: Story = {
  name: "With title",
  render: () =>
    renderJsx(
      <div class={s.stack}>
        <div class={s.row}>
          <Button
            variant="secondary"
            onClick={() =>
              toast.success("「HonoX と vanilla-extract でポートフォリオを作る」を公開しました", {
                title: "公開しました",
              })
            }
          >
            見出し付き
          </Button>
          <Button
            variant="secondary"
            onClick={() => toast.info("閉じるまで消えない通知", { duration: 0 })}
          >
            自動で消えない (duration: 0)
          </Button>
        </div>
        <Toaster />
      </div>,
    ),
};

export const Stacked: Story = {
  name: "Stacked (max=5)",
  render: () =>
    renderJsx(
      <div class={s.stack}>
        <div class={s.row}>
          <Button
            variant="secondary"
            onClick={() => toast.info(`通知 ${++count}`, { duration: 10000 })}
          >
            通知を追加
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              for (let i = 0; i < 7; i++) toast.success(`まとめて追加した通知 ${++count}`);
            }}
          >
            7 件まとめて追加
          </Button>
        </div>
        <p class={s.note}>同時に出すのは最新の 5 件まで</p>
        <Toaster />
      </div>,
    ),
};

export const Initial: Story = {
  name: "Initial (サーバーから渡す通知)",
  render: () =>
    renderJsx(
      <div class={s.stack}>
        <p class={s.note}>
          フォーム送信後のリダイレクト先などで、サーバーから渡した通知を最初から出す例 (initial)
        </p>
        <Toaster initial={[{ message: "プロフィールを保存しました", tone: "success" }]} />
      </div>,
    ),
};
