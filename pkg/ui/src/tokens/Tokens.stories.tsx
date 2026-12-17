import type { Meta, StoryObj } from "@storybook/html-vite";
import type { Child } from "hono/jsx";
import { renderJsx } from "../render";
import { space, vars } from "../styles/tokens";
import * as s from "./tokens.css";

/**
 * デザイントークンの一覧 (pkg/ui/src/styles/theme.css.ts)
 *
 * vars (CSS 変数) を参照して表示するため、theme.css.ts を変更するとここにも反映される。
 * ツールバーの Theme でライト / ダークを切り替えられる
 */
const meta = {
  title: "Tokens",
  parameters: {
    layout: "padded",
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const Section = ({ title, children }: { title: string; children: Child }) => (
  <section class={s.section}>
    <h2 class={s.heading}>{title}</h2>
    {children}
  </section>
);

const Swatch = ({ name, color, note }: { name: string; color: string; note?: string }) => (
  <div class={s.swatch}>
    <div class={s.swatchColor} style={{ backgroundColor: color }} />
    <p class={s.label}>{name}</p>
    {note ? <p class={s.note}>{note}</p> : null}
  </div>
);

const Scale = ({ name, colors }: { name: string; colors: Record<number, string> }) => (
  <div class={s.scale}>
    <h3 class={s.subheading}>{name}</h3>
    <div class={s.row}>
      {Object.entries(colors).map(([step, color]) => (
        <Swatch
          name={`${name}[${step}]`}
          color={color}
          note={name === "primary" && step === "950" ? "#210033" : undefined}
        />
      ))}
    </div>
  </div>
);

const roles = [
  ["background", "ページの背景"],
  ["surface", "カード等の背景"],
  ["surfaceHover", "surface の hover"],
  ["foreground", "本文"],
  ["muted", "補足のテキスト"],
  ["subtle", "アイコン・控えめな文字"],
  ["border", "区切り線・枠"],
  ["borderStrong", "入力欄の枠"],
  ["ring", "focus ring"],
  ["link", "リンク"],
  ["onPrimary", "primary の塗りの上の文字"],
  ["dangerText", "エラーの文字"],
  ["placeholder", "入力欄の placeholder"],
] as const;

export const Colors: Story = {
  render: () =>
    renderJsx(
      <div>
        <Section title="カラースケール (ベースカラー #210033)">
          <Scale name="primary" colors={vars.color.primary} />
        </Section>
        <Section title="セマンティックカラー">
          {(["success", "info", "caution", "danger"] as const).map((name) => (
            <Scale name={name} colors={vars.color[name]} />
          ))}
        </Section>
        <Section title="用途ごとの色 (ツールバーの Theme でライト / ダークを切り替え)">
          <div class={s.row}>
            {roles.map(([name, note]) => (
              <Swatch name={name} color={vars.color[name]} note={note} />
            ))}
          </div>
        </Section>
      </div>,
    ),
};

export const Typography: Story = {
  render: () =>
    renderJsx(
      <div>
        <Section title="フォント">
          <p style={{ fontFamily: vars.font.sans, fontSize: vars.fontSize.lg }}>
            font.sans: ポートフォリオ Portfolio 0123456789
          </p>
          <p style={{ fontFamily: vars.font.serif, fontSize: vars.fontSize.lg }}>
            font.serif: ポートフォリオ Portfolio 0123456789
          </p>
          <p style={{ fontFamily: vars.font.mono, fontSize: vars.fontSize.lg }}>
            font.mono: const portfolio = "Daaaai0809";
          </p>
        </Section>
        <Section title="文字サイズ (fontSize)">
          {Object.entries(vars.fontSize).map(([size, value]) => (
            <p class={s.text} style={{ fontSize: value }}>
              <span class={s.sizeLabel}>{size}</span>
              デザインシステム Design System
            </p>
          ))}
        </Section>
        <Section title="太さ (fontWeight)">
          {Object.entries(vars.fontWeight).map(([weight, value]) => (
            <p style={{ fontWeight: value }}>{weight}: デザインシステム</p>
          ))}
        </Section>
        <Section title="行の高さ (lineHeight)">
          {Object.entries(vars.lineHeight).map(([name, value]) => (
            <p class={s.text} style={{ lineHeight: value, maxWidth: "24rem" }}>
              <span class={s.sizeLabel}>{name}</span>
              デザインシステムは、web / admin
              で一貫した見た目を保つためのトークンとコンポーネントの集まり。
            </p>
          ))}
        </Section>
      </div>,
    ),
};

const spacings = [1, 2, 3, 4, 6, 8, 12, 16];

export const SpacingRadiusShadow: Story = {
  name: "Spacing / Radius / Shadow",
  render: () =>
    renderJsx(
      <div>
        <Section title="余白 (space(n) = spacing (0.25rem) の n 倍)">
          {spacings.map((n) => (
            <div class={s.spacingRow}>
              <span class={s.sizeLabel}>space({n})</span>
              <div class={s.spacingBar} style={{ width: space(n) }} />
              <span class={s.note}>{n * 4}px</span>
            </div>
          ))}
        </Section>
        <Section title="角丸 (radius)">
          <div class={s.shapeRow}>
            {Object.entries(vars.radius).map(([name, value]) => (
              <div class={s.shapeItem}>
                <div class={s.radiusBox} style={{ borderRadius: value }} />
                <p class={s.label}>{name}</p>
              </div>
            ))}
          </div>
        </Section>
        <Section title="影 (shadow)">
          <div class={s.shapeRow}>
            {Object.entries(vars.shadow).map(([name, value]) => (
              <div class={s.shapeItem}>
                <div class={s.shadowBox} style={{ boxShadow: value }} />
                <p class={s.label}>{name}</p>
              </div>
            ))}
          </div>
        </Section>
      </div>,
    ),
};
