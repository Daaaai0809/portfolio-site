import type { Meta, StoryObj } from "@storybook/html-vite";
import { renderJsx } from "../../render";
import { Popover } from "./popover";
import * as s from "./popover.stories.css";

/**
 * ポップアップ (@portfolio/ui/components の Popover)
 *
 * ボタンのクリックで開き、Esc・外側のクリックで閉じる。Tab キーでボタンから中身 (リンク等) に移れる
 */
const meta = {
  title: "Components/Popover",
} satisfies Meta;

export default meta;
type Story = StoryObj;

export const Placements: Story = {
  render: () =>
    renderJsx(
      <div class={s.center}>
        <div class={s.row}>
          {(["top", "bottom", "left", "right"] as const).map((placement) => (
            <Popover id={`placement-${placement}`} label={placement} placement={placement}>
              <p class={s.text}>
                placement="{placement}" の吹き出し。入りきらないときは反対側に出る。
              </p>
            </Popover>
          ))}
        </div>
      </div>,
    ),
};

export const Info: Story = {
  name: "Info (補足情報)",
  render: () =>
    renderJsx(
      <div class={s.row}>
        <span class={s.label}>
          公開日
          <Popover id="info-published" label="公開日について" trigger="info" title="公開日について">
            <p class={s.text}>
              公開日を過ぎると、公開サイトの一覧に表示されます。未来の日付を指定すると予約投稿になります。
            </p>
          </Popover>
        </span>
      </div>,
    ),
};

export const WithLink: Story = {
  name: "With link (中にリンク)",
  render: () =>
    renderJsx(
      <Popover id="with-link" label="Markdown の書き方" title="Markdown の書き方">
        <p class={s.text}>
          GFM (表・チェックリスト) と数式 ($...$) が使えます。詳しくは{" "}
          <a class={s.link} href="#markdown">
            記法の一覧
          </a>{" "}
          を参照してください。
        </p>
      </Popover>,
    ),
};
