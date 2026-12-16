import type { Meta, StoryObj } from "@storybook/html-vite";
import type { Child } from "hono/jsx";
import { renderJsx } from "../render";
import * as sample from "./vanilla-extract-sample.css";

/**
 * デザイントークンの一覧 (pkg/ui/src/styles/theme.css)
 *
 * theme.css のトークンから生成したクラスで表示するため、theme.css を変更するとここにも反映される
 * (クラス名は動的に組み立てるため、.storybook/storybook.css の @source inline で生成している)
 */
const meta = {
  title: "Tokens",
  parameters: {
    layout: "padded",
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const scaleSteps = ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900", "950"];
const semanticSteps = ["50", "100", "500", "600", "700", "800"];

const Section = ({ title, children }: { title: string; children: Child }) => (
  <section class="mb-10">
    <h2 class="mb-4 text-xl font-bold">{title}</h2>
    {children}
  </section>
);

const Swatch = ({ name, note }: { name: string; note?: string }) => (
  <div class="w-24">
    <div class={`h-14 rounded-md border border-border bg-${name}`} />
    <p class="mt-1 font-mono text-xs">{name}</p>
    {note ? <p class="text-xs text-subtle">{note}</p> : null}
  </div>
);

const Scale = ({ name, steps }: { name: string; steps: string[] }) => (
  <div class="mb-6">
    <h3 class="mb-2 font-bold">{name}</h3>
    <div class="flex flex-wrap gap-3">
      {steps.map((step) => (
        <Swatch
          name={`${name}-${step}`}
          note={name === "primary" && step === "950" ? "#210033" : undefined}
        />
      ))}
    </div>
  </div>
);

export const Colors: Story = {
  render: () =>
    renderJsx(
      <div>
        <Section title="カラースケール (ベースカラー #210033)">
          <Scale name="primary" steps={scaleSteps} />
        </Section>
        <Section title="セマンティックカラー">
          {["success", "info", "caution", "danger"].map((name) => (
            <Scale name={name} steps={semanticSteps} />
          ))}
        </Section>
        <Section title="用途ごとの色 (ツールバーの Theme でライト / ダークを切り替え)">
          <div class="flex flex-wrap gap-3">
            <Swatch name="background" note="ページの背景" />
            <Swatch name="surface" note="カード等の背景" />
            <Swatch name="surface-hover" note="surface の hover" />
            <Swatch name="foreground" note="本文" />
            <Swatch name="muted" note="補足のテキスト" />
            <Swatch name="subtle" note="placeholder・アイコン" />
            <Swatch name="border" note="区切り線・枠" />
            <Swatch name="border-strong" note="入力欄の枠" />
            <Swatch name="ring" note="focus ring" />
            <Swatch name="link" note="リンク" />
          </div>
        </Section>
      </div>,
    ),
};

const textSizes = ["xs", "sm", "base", "lg", "xl", "2xl", "3xl", "4xl"] as const;
const textSizeClass: Record<(typeof textSizes)[number], string> = {
  xs: "text-xs",
  sm: "text-sm",
  base: "text-base",
  lg: "text-lg",
  xl: "text-xl",
  "2xl": "text-2xl",
  "3xl": "text-3xl",
  "4xl": "text-4xl",
};

export const Typography: Story = {
  render: () =>
    renderJsx(
      <div>
        <Section title="フォント">
          <p class="font-sans text-lg">font-sans: ポートフォリオ Portfolio 0123456789</p>
          <p class="font-mono text-lg">font-mono: const portfolio = "Daaaai0809";</p>
        </Section>
        <Section title="文字サイズ">
          {textSizes.map((size) => (
            <p class={`${textSizeClass[size]} mb-2`}>
              <span class="mr-4 inline-block w-20 font-mono text-xs text-subtle">text-{size}</span>
              デザインシステム Design System
            </p>
          ))}
        </Section>
        <Section title="太さ">
          <p class="font-normal">font-normal: デザインシステム</p>
          <p class="font-medium">font-medium: デザインシステム</p>
          <p class="font-bold">font-bold: デザインシステム</p>
        </Section>
      </div>,
    ),
};

const spacings = [1, 2, 3, 4, 6, 8, 12, 16];
const radii = ["sm", "md", "lg", "xl", "full"];
const shadows = ["xs", "sm", "md", "lg"];

export const SpacingRadiusShadow: Story = {
  name: "Spacing / Radius / Shadow",
  render: () =>
    renderJsx(
      <div>
        <Section title="余白 (--spacing: 0.25rem の倍数)">
          {spacings.map((n) => (
            <div class="mb-2 flex items-center gap-4">
              <span class="w-16 font-mono text-xs">{n}</span>
              <div
                class="h-4 rounded-sm bg-primary-500"
                style={{ width: `calc(var(--spacing) * ${n})` }}
              />
              <span class="text-xs text-subtle">{n * 4}px</span>
            </div>
          ))}
        </Section>
        <Section title="角丸">
          <div class="flex flex-wrap gap-4">
            {radii.map((r) => (
              <div class="text-center">
                <div class={`size-20 border border-border-strong bg-surface rounded-${r}`} />
                <p class="mt-1 font-mono text-xs">rounded-{r}</p>
              </div>
            ))}
          </div>
        </Section>
        <Section title="影">
          <div class="flex flex-wrap gap-6">
            {shadows.map((s) => (
              <div class="text-center">
                <div class={`size-24 rounded-lg bg-background shadow-${s}`} />
                <p class="mt-2 font-mono text-xs">shadow-{s}</p>
              </div>
            ))}
          </div>
        </Section>
      </div>,
    ),
};

export const VanillaExtract: Story = {
  name: "vanilla-extract",
  render: () =>
    renderJsx(
      <Section title="vanilla-extract から参照する (@portfolio/ui/vars)">
        <div class={sample.card}>
          <p class={sample.title}>vars.color.link</p>
          <p class={sample.code}>
            import {"{ vars }"} from "@portfolio/ui/vars";
            <br />
            style({"{ color: vars.color.foreground }"})
          </p>
          <span class={sample.badge}>vars.color.success[100] / [800]</span>
        </div>
      </Section>,
    ),
};
