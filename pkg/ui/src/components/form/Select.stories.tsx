import type { FieldErrors } from "@portfolio/schema";
import type { Meta, StoryObj } from "@storybook/html-vite";
import { useState } from "hono/jsx";
import { renderJsx } from "../../render";
import { Button } from "../button";
import { Select, SelectField } from "./select";
import * as s from "./select.stories.css";

type Args = {
  label: string;
  placeholder: string;
  description: string;
  error: string;
  required: boolean;
  disabled: boolean;
  size: "sm" | "md";
};

const sortOptions = [
  { value: "publishedAt:desc", label: "公開日が新しい順" },
  { value: "publishedAt:asc", label: "公開日が古い順" },
  { value: "title:asc", label: "タイトル順" },
];

/**
 * セレクトボックス (@portfolio/ui/components の Select / SelectField)
 *
 * ネイティブの <select> の見た目を入力欄に揃えたもの。開いたときの一覧はブラウザ (OS) の標準のまま。
 * キーボード (Tab でフォーカス、矢印キー・Space で選択) もブラウザの標準の動作
 */
const meta = {
  title: "Components/Select",
  args: {
    label: "並び順",
    placeholder: "選択してください",
    description: "",
    error: "",
    required: false,
    disabled: false,
    size: "md",
  },
  argTypes: {
    size: { control: "inline-radio", options: ["sm", "md"] },
  },
  render: ({ placeholder, description, error, ...args }) =>
    renderJsx(
      <div class={s.stack}>
        <SelectField
          {...args}
          name="sort"
          options={sortOptions}
          placeholder={placeholder || undefined}
          description={description || undefined}
          errors={error ? [error] : undefined}
        />
      </div>,
    ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const States: Story = {
  render: () =>
    renderJsx(
      <div class={s.stack}>
        <SelectField name="default" label="通常" options={sortOptions} value="publishedAt:desc" />
        <SelectField
          name="placeholder"
          label="未選択 (placeholder)"
          options={sortOptions}
          placeholder="選択してください"
          required
        />
        <SelectField
          name="described"
          label="補足テキスト付き"
          options={sortOptions}
          value="title:asc"
          description="一覧の並び順を変更します"
        />
        <SelectField
          name="invalid"
          label="エラー"
          options={sortOptions}
          placeholder="選択してください"
          required
          errors={["並び順を選択してください"]}
        />
        <SelectField
          name="disabled"
          label="無効 (disabled)"
          options={sortOptions}
          value="publishedAt:desc"
          disabled
        />
        <SelectField
          name="disabledOption"
          label="選べない選択肢を含む"
          options={[
            { value: "20", label: "20 件" },
            { value: "50", label: "50 件" },
            { value: "100", label: "100 件 (準備中)", disabled: true },
          ]}
          value="20"
        />
      </div>,
    ),
};

export const Toolbar: Story = {
  name: "Toolbar (size=sm)",
  render: () =>
    renderJsx(
      <div class={s.toolbar}>
        <label class={s.toolbarLabel} for="perPage">
          表示件数
        </label>
        <Select
          id="perPage"
          name="perPage"
          size="sm"
          fullWidth={false}
          value="20"
          options={[
            { value: "20", label: "20 件" },
            { value: "50", label: "50 件" },
            { value: "100", label: "100 件" },
          ]}
        />
        <label class={s.toolbarLabel} for="order">
          並び順
        </label>
        <Select
          id="order"
          name="order"
          size="sm"
          fullWidth={false}
          value="publishedAt:desc"
          options={sortOptions}
        />
      </div>,
    ),
};

export const WithChildren: Story = {
  name: "With <option> children",
  render: () =>
    renderJsx(
      <div class={s.stack}>
        <SelectField name="status" label="状態" placeholder="選択してください">
          <optgroup label="公開">
            <option value="published">公開中</option>
            <option value="scheduled">予約投稿</option>
          </optgroup>
          <optgroup label="非公開">
            <option value="draft">下書き</option>
            <option value="archived">アーカイブ</option>
          </optgroup>
        </SelectField>
      </div>,
    ),
};

// NOTE: AdminService などが返す AppError の fieldErrors (pkg/schema の FieldErrors) の例
const fieldErrors: FieldErrors = { perPage: ["20 / 50 / 100 のいずれかを選択してください"] };

const FormDemo = () => {
  const [submitted, setSubmitted] = useState("");
  return (
    <form
      class={s.stack}
      onSubmit={(event: Event) => {
        event.preventDefault();
        const data = new FormData(event.target as HTMLFormElement);
        setSubmitted(JSON.stringify(Object.fromEntries(data)));
      }}
    >
      <SelectField
        name="perPage"
        label="1 ページの件数"
        required
        placeholder="選択してください"
        options={[
          { value: "20", label: "20 件" },
          { value: "50", label: "50 件" },
          { value: "100", label: "100 件" },
        ]}
        errors={fieldErrors}
      />
      <SelectField name="sort" label="並び順" options={sortOptions} value="publishedAt:desc" />
      <div>
        <Button type="submit">送信する</Button>
      </div>
      <p class={s.result}>送信した値: {submitted || "(未送信)"}</p>
    </form>
  );
};

export const InForm: Story = {
  name: "In form (FieldErrors)",
  render: () => renderJsx(<FormDemo />),
};
