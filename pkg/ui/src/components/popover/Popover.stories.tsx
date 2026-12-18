import type { Meta, StoryObj } from "@storybook/react-vite";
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
  render: () => (
    <div className={s.center}>
      <div className={s.row}>
        {(["top", "bottom", "left", "right"] as const).map((placement) => (
          <Popover
            key={placement}
            id={`placement-${placement}`}
            label={placement}
            placement={placement}
          >
            <p className={s.text}>
              placement="{placement}" の吹き出し。入りきらないときは反対側に出る。
            </p>
          </Popover>
        ))}
      </div>
    </div>
  ),
};

export const Info: Story = {
  name: "Info (補足情報)",
  render: () => (
    <div className={s.row}>
      <span className={s.label}>
        公開日
        <Popover id="info-published" label="公開日について" trigger="info" title="公開日について">
          <p className={s.text}>
            公開日を過ぎると、公開サイトの一覧に表示されます。未来の日付を指定すると予約投稿になります。
          </p>
        </Popover>
      </span>
    </div>
  ),
};

export const WithLink: Story = {
  name: "With link (中にリンク)",
  render: () => (
    <Popover id="with-link" label="Markdown の書き方" title="Markdown の書き方">
      <p className={s.text}>
        GFM (表・チェックリスト) と数式 ($...$) が使えます。詳しくは{" "}
        <a className={s.link} href="#markdown">
          記法の一覧
        </a>{" "}
        を参照してください。
      </p>
    </Popover>
  ),
};
