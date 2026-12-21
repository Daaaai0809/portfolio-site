import { Fragment } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, type ButtonProps } from "./button";
import * as s from "./button.stories.css";

type Args = {
  label: string;
  variant: NonNullable<ButtonProps["variant"]>;
  size: NonNullable<ButtonProps["size"]>;
  loading: boolean;
  disabled: boolean;
  href: string;
};

/**
 * ボタン (@portfolio/ui/components の Button)
 *
 * hover / focus-visible はマウスを乗せる・Tab キーでフォーカスして確認する
 */
const meta = {
  title: "Components/Button",
  args: {
    label: "保存する",
    variant: "primary",
    size: "md",
    loading: false,
    disabled: false,
    href: "",
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["primary", "secondary", "ghost", "danger"] },
    size: { control: "inline-radio", options: ["sm", "md", "lg"] },
    href: { control: "text", description: "指定すると <a> として描画する" },
  },
  render: ({ label, href, ...args }) =>
    href ? (
      <Button {...args} href={href}>
        {label}
      </Button>
    ) : (
      <Button {...args}>{label}</Button>
    ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

const variants = ["primary", "secondary", "ghost", "danger"] as const;
const sizes = ["sm", "md", "lg"] as const;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <div className={s.grid}>
      <span />
      {sizes.map((size) => (
        <span key={size} className={s.caption}>
          {size}
        </span>
      ))}
      {variants.map((variant) => (
        <Fragment key={variant}>
          <span className={s.caption}>{variant}</span>
          {sizes.map((size) => (
            <div key={size}>
              <Button variant={variant} size={size}>
                ボタン
              </Button>
            </div>
          ))}
        </Fragment>
      ))}
    </div>
  ),
};

export const States: Story = {
  render: () => (
    <div className={s.stack}>
      {(
        [
          ["default", {}],
          ["disabled", { disabled: true }],
          ["loading", { loading: true }],
        ] as const
      ).map(([name, state]) => (
        <div key={name}>
          <p className={s.caption}>{name}</p>
          <div className={s.row}>
            {variants.map((variant) => (
              <Button key={variant} variant={variant} {...state}>
                {variant}
              </Button>
            ))}
          </div>
        </div>
      ))}
    </div>
  ),
};

export const AsLink: Story = {
  name: "As link (<a>)",
  render: () => (
    <div className={s.stack}>
      <div>
        <p className={s.caption}>href を渡すと &lt;a&gt; になる</p>
        <div className={s.row}>
          {variants.map((variant) => (
            <Button key={variant} variant={variant} href="#">
              {variant}
            </Button>
          ))}
        </div>
      </div>
      <div>
        <p className={s.caption}>disabled (href を外し aria-disabled を付ける)</p>
        <div className={s.row}>
          {variants.map((variant) => (
            <Button key={variant} variant={variant} href="#" disabled>
              {variant}
            </Button>
          ))}
        </div>
      </div>
    </div>
  ),
};

export const WithIcon: Story = {
  name: "With icon",
  render: () => (
    <div className={s.row}>
      <Button>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        追加する
      </Button>
      <Button variant="secondary" aria-label="追加する">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </Button>
    </div>
  ),
};
