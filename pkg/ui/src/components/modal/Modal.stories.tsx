import type { Meta, StoryObj } from "@storybook/html-vite";
import { useState } from "hono/jsx";
import { renderJsx } from "../../render";
import { Button } from "../button";
import { TextField } from "../form";
import { ConfirmDialog } from "./confirm-dialog";
import { Modal } from "./modal";
import * as s from "./modal.stories.css";

/**
 * モーダル (@portfolio/ui/components の Modal / ConfirmDialog)
 *
 * ボタンで開き、Esc・背景のクリック・閉じるボタンで閉じる。開いている間は Tab キーのフォーカスがモーダル内に留まり、
 * 閉じると開いたボタンにフォーカスが戻る。アプリでは island から使う
 */
const meta = {
  title: "Components/Modal",
} satisfies Meta;

export default meta;
type Story = StoryObj;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const BasicDemo = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>モーダルを開く</Button>
      <Modal
        id="basic-modal"
        open={open}
        onClose={() => setOpen(false)}
        title="プロフィールを編集"
        description="公開サイトの Home に表示されます"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              キャンセル
            </Button>
            <Button onClick={() => setOpen(false)}>保存する</Button>
          </>
        }
      >
        <TextField name="displayName" label="表示名" value="Daaaai0809" autofocus />
      </Modal>
    </>
  );
};

export const Basic: Story = { render: () => renderJsx(<BasicDemo />) };

const SizesDemo = () => {
  const [size, setSize] = useState<"sm" | "md" | "lg" | undefined>(undefined);
  return (
    <div class={s.row}>
      {(["sm", "md", "lg"] as const).map((value) => (
        <Button variant="secondary" onClick={() => setSize(value)}>
          {value}
        </Button>
      ))}
      <Modal
        id="sizes-modal"
        open={size !== undefined}
        onClose={() => setSize(undefined)}
        size={size}
        title={`size="${size}"`}
      >
        <p class={s.text}>モーダルの最大幅は sm: 24rem / md: 32rem / lg: 48rem。</p>
      </Modal>
    </div>
  );
};

export const Sizes: Story = { render: () => renderJsx(<SizesDemo />) };

const LongContentDemo = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        長い内容のモーダルを開く
      </Button>
      <Modal
        id="long-modal"
        open={open}
        onClose={() => setOpen(false)}
        title="利用規約"
        footer={<Button onClick={() => setOpen(false)}>同意する</Button>}
      >
        <div class={s.paragraphs}>
          {Array.from({ length: 12 }, (_, i) => (
            <p class={s.text}>
              第 {i + 1} 条:
              内容が画面に収まらないときは、本文だけがスクロールし、タイトルと下部のボタンは固定される。
            </p>
          ))}
        </div>
      </Modal>
    </>
  );
};

export const LongContent: Story = {
  name: "Long content",
  render: () => renderJsx(<LongContentDemo />),
};

const ConfirmDemo = () => {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState("");
  return (
    <>
      <Button onClick={() => setOpen(true)}>公開する</Button>
      <ConfirmDialog
        id="confirm-dialog"
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={async () => {
          await sleep(1000);
          setResult("公開しました");
        }}
        title="記事を公開しますか?"
        description="公開すると公開サイトの一覧に表示されます"
        confirmLabel="公開する"
      />
      <p class={s.result}>{result}</p>
    </>
  );
};

export const Confirm: Story = { render: () => renderJsx(<ConfirmDemo />) };

const DeleteDemo = () => {
  const [open, setOpen] = useState(false);
  const [fail, setFail] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState("");
  return (
    <>
      <div class={s.row}>
        <Button
          variant="danger"
          onClick={() => {
            setFail(false);
            setError("");
            setOpen(true);
          }}
        >
          削除する
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            setFail(true);
            setError("");
            setOpen(true);
          }}
        >
          削除する (失敗する例)
        </Button>
      </div>
      <ConfirmDialog
        id="delete-dialog"
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={async () => {
          setError("");
          await sleep(1000);
          if (fail) {
            setError("削除できませんでした。時間をおいてもう一度お試しください");
            throw new Error("failed");
          }
          setResult("削除しました");
        }}
        title="記事を削除しますか?"
        description="この操作は取り消せません"
        confirmLabel="削除する"
        tone="danger"
      >
        {error ? (
          <p class={s.error} role="alert">
            {error}
          </p>
        ) : null}
      </ConfirmDialog>
      <p class={s.result}>{result}</p>
    </>
  );
};

export const Delete: Story = {
  name: "Confirm (danger)",
  render: () => renderJsx(<DeleteDemo />),
};

const NoBackdropCloseDemo = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        背景のクリックで閉じないモーダル
      </Button>
      <Modal
        id="no-backdrop-modal"
        open={open}
        onClose={() => setOpen(false)}
        closeOnBackdrop={false}
        title="入力中の内容があります"
        footer={<Button onClick={() => setOpen(false)}>閉じる</Button>}
      >
        <p class={s.text}>
          closeOnBackdrop=false のときは背景をクリックしても閉じない (Esc・閉じるボタンでは閉じる)。
        </p>
      </Modal>
    </>
  );
};

export const NoBackdropClose: Story = {
  name: "closeOnBackdrop=false",
  render: () => renderJsx(<NoBackdropCloseDemo />),
};
