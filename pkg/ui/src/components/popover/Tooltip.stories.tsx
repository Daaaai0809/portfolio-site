import type { Meta, StoryObj } from "@storybook/html-vite";
import { renderJsx } from "../../render";
import { Button } from "../button";
import { Tooltip } from "./tooltip";
import * as s from "./popover.stories.css";

/**
 * ツールチップ (@portfolio/ui/components の Tooltip)
 *
 * マウスを乗せる (少し待つ)・Tab キーでフォーカスすると出る。吹き出しの上にマウスを移しても消えない。Esc で消せる
 */
const meta = {
  title: "Components/Tooltip",
} satisfies Meta;

export default meta;
type Story = StoryObj;

const EditIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path
      d="M10.5 2.5l3 3L6 13H3v-3l7.5-7.5z"
      stroke="currentColor"
      stroke-width="1.4"
      stroke-linejoin="round"
    />
  </svg>
);

const TrashIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path
      d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5"
      stroke="currentColor"
      stroke-width="1.4"
      stroke-linejoin="round"
    />
  </svg>
);

export const IconButtons: Story = {
  name: "Icon buttons",
  render: () =>
    renderJsx(
      <div class={s.center}>
        <div class={s.row}>
          <Tooltip content="編集">
            <button type="button" class={s.iconButton} aria-label="編集">
              <EditIcon />
            </button>
          </Tooltip>
          <Tooltip content="削除 (元に戻せません)">
            <button type="button" class={s.iconButton} aria-label="削除">
              <TrashIcon />
            </button>
          </Tooltip>
          <Tooltip content="下に出すツールチップ" placement="bottom">
            <Button variant="secondary">placement="bottom"</Button>
          </Tooltip>
        </div>
      </div>,
    ),
};

export const LongText: Story = {
  name: "Long text",
  render: () =>
    renderJsx(
      <div class={s.center}>
        <Tooltip content="長い説明は最大幅 (16rem) で折り返す。ツールチップには短い説明だけを書き、長い説明や操作できる内容は Popover を使う。">
          <Button variant="secondary">長い説明</Button>
        </Tooltip>
      </div>,
    ),
};
