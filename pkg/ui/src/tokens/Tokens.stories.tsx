import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";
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

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className={s.section}>
    <h2 className={s.heading}>{title}</h2>
    {children}
  </section>
);

const Swatch = ({ name, color, note }: { name: string; color: string; note?: string }) => (
  <div className={s.swatch}>
    <div className={s.swatchColor} style={{ backgroundColor: color }} />
    <p className={s.label}>{name}</p>
    {note ? <p className={s.note}>{note}</p> : null}
  </div>
);

const Scale = ({ name, colors }: { name: string; colors: Record<number, string> }) => (
  <div className={s.scale}>
    <h3 className={s.subheading}>{name}</h3>
    <div className={s.row}>
      {Object.entries(colors).map(([step, color]) => (
        <Swatch
          key={step}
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
  render: () => (
    <div>
      <Section title="カラースケール (ベースカラー #210033)">
        <Scale name="primary" colors={vars.color.primary} />
      </Section>
      <Section title="セマンティックカラー">
        {(["success", "info", "caution", "danger"] as const).map((name) => (
          <Scale key={name} name={name} colors={vars.color[name]} />
        ))}
      </Section>
      <Section title="用途ごとの色 (ツールバーの Theme でライト / ダークを切り替え)">
        <div className={s.row}>
          {roles.map(([name, note]) => (
            <Swatch key={name} name={name} color={vars.color[name]} note={note} />
          ))}
        </div>
      </Section>
    </div>
  ),
};

export const Typography: Story = {
  render: () => (
    <div>
      <Section title="フォント">
        <p style={{ fontFamily: vars.font.sans, fontSize: vars.fontSize.lg }}>
          font.sans: ポートフォリオ Portfolio 0123456789
        </p>
        <p style={{ fontFamily: vars.font.mono, fontSize: vars.fontSize.lg }}>
          font.mono: const portfolio = "Daaaai0809";
        </p>
      </Section>
      <Section title="文字サイズ (fontSize)">
        {Object.entries(vars.fontSize).map(([size, value]) => (
          <p key={size} className={s.text} style={{ fontSize: value }}>
            <span className={s.sizeLabel}>{size}</span>
            デザインシステム Design System
          </p>
        ))}
      </Section>
      <Section title="太さ (fontWeight)">
        {Object.entries(vars.fontWeight).map(([weight, value]) => (
          <p key={weight} style={{ fontWeight: value }}>
            {weight}: デザインシステム
          </p>
        ))}
      </Section>
      <Section title="行の高さ (lineHeight)">
        {Object.entries(vars.lineHeight).map(([name, value]) => (
          <p key={name} className={s.text} style={{ lineHeight: value, maxWidth: "24rem" }}>
            <span className={s.sizeLabel}>{name}</span>
            デザインシステムは、web / admin
            で一貫した見た目を保つためのトークンとコンポーネントの集まり。
          </p>
        ))}
      </Section>
    </div>
  ),
};

const spacings = [1, 2, 3, 4, 6, 8, 12, 16];

export const SpacingRadiusShadow: Story = {
  name: "Spacing / Radius / Shadow",
  render: () => (
    <div>
      <Section title="余白 (space(n) = spacing (0.25rem) の n 倍)">
        {spacings.map((n) => (
          <div key={n} className={s.spacingRow}>
            <span className={s.sizeLabel}>space({n})</span>
            <div className={s.spacingBar} style={{ width: space(n) }} />
            <span className={s.note}>{n * 4}px</span>
          </div>
        ))}
      </Section>
      <Section title="角丸 (radius)">
        <div className={s.shapeRow}>
          {Object.entries(vars.radius).map(([name, value]) => (
            <div key={name} className={s.shapeItem}>
              <div className={s.radiusBox} style={{ borderRadius: value }} />
              <p className={s.label}>{name}</p>
            </div>
          ))}
        </div>
      </Section>
      <Section title="影 (shadow)">
        <div className={s.shapeRow}>
          {Object.entries(vars.shadow).map(([name, value]) => (
            <div key={name} className={s.shapeItem}>
              <div className={s.shadowBox} style={{ boxShadow: value }} />
              <p className={s.label}>{name}</p>
            </div>
          ))}
        </div>
      </Section>
    </div>
  ),
};
