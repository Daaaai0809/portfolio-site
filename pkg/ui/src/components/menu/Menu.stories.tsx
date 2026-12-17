import type { Meta, StoryObj } from "@storybook/html-vite";
import { useState } from "hono/jsx";
import { renderJsx } from "../../render";
import { visuallyHidden } from "../../styles/utilities.css";
import { Menu, MenuItem, MenuSeparator } from "./menu";
import * as s from "./menu.stories.css";

/**
 * プルダウン (@portfolio/ui/components の Menu / MenuItem / MenuSeparator)
 *
 * ボタンで開き、↑↓ / Home / End で項目を移動、Enter / Space で選択、Esc・Tab・外側のクリックで閉じる。
 * ボタンにフォーカスして ↓ / ↑ を押しても開く。アプリでは island から使う
 */
const meta = {
  title: "Components/Menu",
} satisfies Meta;

export default meta;
type Story = StoryObj;

const BasicDemo = () => {
  const [result, setResult] = useState("");
  return (
    <>
      <div class={s.row}>
        <Menu id="basic-menu" label="操作">
          <MenuItem onSelect={() => setResult("編集")}>編集</MenuItem>
          <MenuItem onSelect={() => setResult("複製")}>複製</MenuItem>
          <MenuItem onSelect={() => setResult("アーカイブ")} disabled>
            アーカイブ (無効)
          </MenuItem>
          <MenuSeparator />
          <MenuItem tone="danger" onSelect={() => setResult("削除")}>
            削除
          </MenuItem>
        </Menu>
        <Menu id="link-menu" label="リンク" variant="primary">
          <MenuItem href="#blog">ブログ</MenuItem>
          <MenuItem href="#products">Product</MenuItem>
          <MenuItem href="#career">経歴</MenuItem>
        </Menu>
      </div>
      <p class={s.result}>選んだ項目: {result || "(なし)"}</p>
    </>
  );
};

export const Basic: Story = { render: () => renderJsx(<BasicDemo />) };

const rows = [
  { id: "a", title: "HonoX と vanilla-extract でポートフォリオを作る", status: "公開" },
  { id: "b", title: "デザイントークンをベースカラー 1 色から作る", status: "下書き" },
  { id: "c", title: "Cloudflare Access で管理画面を守る", status: "公開" },
];

const TableDemo = () => {
  const [result, setResult] = useState("");
  return (
    <>
      <table class={s.table}>
        <thead>
          <tr>
            <th class={s.cell}>タイトル</th>
            <th class={s.cell}>状態</th>
            <th class={s.actions}>
              <span class={visuallyHidden}>操作</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr>
              <td class={s.cell}>{row.title}</td>
              <td class={s.cell}>{row.status}</td>
              <td class={s.actions}>
                <Menu
                  id={`row-${row.id}-menu`}
                  label={`「${row.title}」の操作`}
                  iconOnly
                  align="end"
                  size="sm"
                >
                  <MenuItem onSelect={() => setResult(`${row.id}: 編集`)}>編集</MenuItem>
                  <MenuItem onSelect={() => setResult(`${row.id}: プレビュー`)}>
                    プレビュー
                  </MenuItem>
                  <MenuSeparator />
                  <MenuItem tone="danger" onSelect={() => setResult(`${row.id}: 削除`)}>
                    削除
                  </MenuItem>
                </Menu>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p class={s.result}>選んだ項目: {result || "(なし)"}</p>
    </>
  );
};

export const TableRowActions: Story = {
  name: "Table row actions (iconOnly / align=end)",
  render: () => renderJsx(<TableDemo />),
};

export const NearBottom: Story = {
  name: "Near bottom (上に開く)",
  render: () =>
    renderJsx(
      <div class={s.bottom}>
        <Menu id="bottom-menu" label="画面の下端のメニュー">
          <MenuItem onSelect={() => {}}>項目 1</MenuItem>
          <MenuItem onSelect={() => {}}>項目 2</MenuItem>
          <MenuItem onSelect={() => {}}>項目 3</MenuItem>
          <MenuItem onSelect={() => {}}>項目 4</MenuItem>
        </Menu>
      </div>,
    ),
};
