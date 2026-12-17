import type { FieldErrors } from "@portfolio/schema";
import type { Meta, StoryObj } from "@storybook/html-vite";
import { renderJsx } from "../../render";
import { Button } from "../button";
import { DateField, ImageField, TextareaField, TextField } from "./index";
import * as s from "./form.stories.css";

type Args = {
  label: string;
  placeholder: string;
  description: string;
  error: string;
  required: boolean;
  disabled: boolean;
  readonly: boolean;
};

/**
 * フォームのフィールド (@portfolio/ui/components の TextField / TextareaField / DateField / ImageField)
 *
 * errors には pkg/schema の FieldErrors (例: AppError の fieldErrors) をそのまま渡せる。
 * フォーカスは Tab キーで確認する
 */
const meta = {
  title: "Components/Form",
  args: {
    label: "タイトル",
    placeholder: "記事のタイトル",
    description: "一覧と OGP に表示されます",
    error: "",
    required: true,
    disabled: false,
    readonly: false,
  },
  render: ({ label, placeholder, description, error, required, disabled, readonly }) =>
    renderJsx(
      <div class={s.stack}>
        <TextField
          name="title"
          label={label}
          placeholder={placeholder}
          description={description || undefined}
          errors={error ? [error] : undefined}
          required={required}
          disabled={disabled}
          readonly={readonly}
        />
      </div>,
    ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

const sampleImage = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="#210033"/><text x="160" y="98" fill="#fff" font-family="sans-serif" font-size="20" text-anchor="middle">現在の画像</text></svg>',
)}`;

export const Fields: Story = {
  render: () =>
    renderJsx(
      <div class={s.stack}>
        <TextField name="title" label="タイトル" placeholder="記事のタイトル" required />
        <TextareaField
          name="summary"
          label="概要"
          placeholder="記事の概要"
          description="Markdown は使えません"
        />
        <DateField name="publishedOn" label="公開日" required />
        <ImageField
          name="image"
          label="アイキャッチ画像"
          description="PNG / JPEG / WebP / SVG、5MB まで。選ぶとプレビューが表示されます"
        />
        <ImageField name="currentImage" label="画像 (登録済み)" defaultSrc={sampleImage} />
      </div>,
    ),
};

export const States: Story = {
  render: () =>
    renderJsx(
      <div class={s.stack}>
        <TextField name="default" label="通常" placeholder="入力してください" />
        <TextField name="required" label="必須" required />
        <TextField
          name="described"
          label="補足テキスト付き"
          description="半角英数字で入力してください"
        />
        <TextField
          name="invalid"
          label="エラー"
          value="abc"
          description="半角数字で入力してください"
          errors={["数値を入力してください", "1 以上の値を入力してください"]}
        />
        <TextField name="disabled" label="無効 (disabled)" value="変更できません" disabled />
        <TextField
          name="readonly"
          label="読み取り専用 (readonly)"
          value="読み取り専用です"
          readonly
        />
      </div>,
    ),
};

// NOTE: AdminService などが返す AppError の fieldErrors (pkg/schema の FieldErrors) の例
const fieldErrors: FieldErrors = {
  title: ["タイトルを入力してください"],
  publishedOn: ["日付の形式が正しくありません"],
  image: ["5MB 以下の画像を選んでください"],
};

export const WithFieldErrors: Story = {
  name: "With FieldErrors (pkg/schema)",
  render: () =>
    renderJsx(
      <form class={s.stack} novalidate onSubmit={(e: Event) => e.preventDefault()}>
        <p class={s.formError} role="alert">
          入力内容に誤りがあります
        </p>
        <TextField name="title" label="タイトル" required errors={fieldErrors} />
        <TextareaField name="summary" label="概要" errors={fieldErrors} />
        <DateField name="publishedOn" label="公開日" required errors={fieldErrors} />
        <ImageField name="image" label="アイキャッチ画像" errors={fieldErrors} />
        <div class={s.actions}>
          <Button type="submit">保存する</Button>
          <Button variant="secondary">キャンセル</Button>
        </div>
      </form>,
    ),
};
