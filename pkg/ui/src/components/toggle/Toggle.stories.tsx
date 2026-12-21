import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Button } from "../button";
import { Toggle } from "./toggle";
import * as s from "./toggle.stories.css";

type Args = {
  label: string;
  onLabel: string;
  offLabel: string;
  description: string;
  size: "sm" | "md";
  labelPosition: "start" | "end";
  checked: boolean;
  disabled: boolean;
};

/**
 * トグル (@portfolio/ui/components の Toggle)
 *
 * クリック・ラベルのクリック・Space キーで切り替わる。フォーカスは Tab キーで確認する
 */
const meta = {
  title: "Components/Toggle",
  args: {
    label: "公開する",
    onLabel: "公開",
    offLabel: "下書き",
    description: "",
    size: "md",
    labelPosition: "end",
    checked: false,
    disabled: false,
  },
  argTypes: {
    size: { control: "inline-radio", options: ["sm", "md"] },
    labelPosition: { control: "inline-radio", options: ["end", "start"] },
  },
  // NOTE: checked は初期値として渡す (defaultChecked)。Controls で変えたときは作り直して反映する
  render: ({ onLabel, offLabel, description, checked, ...args }) => (
    <Toggle
      {...args}
      key={String(checked)}
      defaultChecked={checked}
      name="published"
      onLabel={onLabel || undefined}
      offLabel={offLabel || undefined}
      description={description || undefined}
    />
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const States: Story = {
  render: () => (
    <div className={s.stack}>
      <Toggle name="off" label="OFF" />
      <Toggle name="on" label="ON" defaultChecked />
      <Toggle name="disabledOff" label="無効 (OFF)" disabled />
      <Toggle name="disabledOn" label="無効 (ON)" defaultChecked disabled />
    </div>
  ),
};

export const Sizes: Story = {
  render: () => (
    <div className={s.stack}>
      <Toggle name="small" label='size="sm"' size="sm" defaultChecked />
      <Toggle name="medium" label='size="md"' size="md" defaultChecked />
    </div>
  ),
};

export const WithStateLabel: Story = {
  name: "With state label",
  render: () => (
    <div className={s.stack}>
      <Toggle name="status" label="公開状態" onLabel="公開" offLabel="下書き" />
      <Toggle
        name="status2"
        label="公開状態"
        onLabel="公開"
        offLabel="下書き"
        description="公開すると公開サイトの一覧に表示されます"
        defaultChecked
      />
      <Toggle
        name="status3"
        label="ラベルを左に置く"
        labelPosition="start"
        onLabel="ON"
        offLabel="OFF"
      />
      <Toggle
        label="name / id なし (id を自動で付ける)"
        description="補足テキストもスイッチに関連付けられる"
      />
    </div>
  ),
};

const FormDemo = () => {
  const [submitted, setSubmitted] = useState("");
  return (
    <form
      className={s.stack}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.target as HTMLFormElement);
        setSubmitted(JSON.stringify(Object.fromEntries(data)));
      }}
    >
      <Toggle name="published" label="公開する" onLabel="公開" offLabel="下書き" />
      <Toggle name="pinned" label="トップに固定する" value="true" />
      <div>
        <Button type="submit">送信する</Button>
      </div>
      <p className={s.result}>送信した値: {submitted || "(未送信)"}</p>
    </form>
  );
};

export const InForm: Story = {
  name: "In form",
  render: () => <FormDemo />,
};
