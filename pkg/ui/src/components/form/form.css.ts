import { style } from "@vanilla-extract/css";
import { recipe } from "@vanilla-extract/recipes";
import { space, vars } from "../../styles/tokens";

export const field = style({
  display: "grid",
  gap: space(1.5),
  minWidth: 0,
});

export const labelRow = style({
  display: "flex",
  alignItems: "center",
  gap: space(2),
});

export const label = style({
  fontSize: vars.fontSize.sm,
  fontWeight: vars.fontWeight.medium,
  color: vars.color.foreground,
});

export const requiredBadge = style({
  paddingInline: space(1.5),
  paddingBlock: space(0.5),
  borderRadius: vars.radius.sm,
  backgroundColor: vars.color.danger[100],
  color: vars.color.danger[800],
  fontSize: vars.fontSize.xs,
  fontWeight: vars.fontWeight.medium,
  lineHeight: 1,
});

export const description = style({
  fontSize: vars.fontSize.sm,
  color: vars.color.muted,
});

export const errorList = style({
  display: "grid",
  gap: space(0.5),
  fontSize: vars.fontSize.sm,
  color: vars.color.dangerText,
});

/** 入力欄 (input / textarea) の共通の見た目。aria-invalid="true" でエラーの見た目になる */
export const control = recipe({
  base: {
    width: "100%",
    border: `1px solid ${vars.color.borderStrong}`,
    borderRadius: vars.radius.md,
    backgroundColor: vars.color.background,
    color: vars.color.foreground,
    fontSize: vars.fontSize.base,
    transitionProperty: "border-color, box-shadow",
    transitionDuration: "150ms",
    selectors: {
      "&::placeholder": { color: vars.color.placeholder, opacity: 1 },
      "&:hover:not(:disabled, [readonly])": { borderColor: vars.color.ring },
      "&:focus-visible": {
        outline: `2px solid ${vars.color.ring}`,
        outlineOffset: "1px",
        borderColor: vars.color.ring,
      },
      "&[aria-invalid='true']": { borderColor: vars.color.danger[600] },
      "&[aria-invalid='true']:focus-visible": { outlineColor: vars.color.danger[500] },
      "&:disabled": { opacity: 0.5, cursor: "not-allowed", backgroundColor: vars.color.surface },
      "&[readonly]": { backgroundColor: vars.color.surface },
    },
  },
  variants: {
    kind: {
      input: {
        height: space(10),
        paddingInline: space(3),
      },
      textarea: {
        minHeight: space(28),
        paddingInline: space(3),
        paddingBlock: space(2),
        lineHeight: vars.lineHeight.normal,
        resize: "vertical",
      },
      file: {
        paddingInline: space(1.5),
        paddingBlock: space(1.5),
        fontSize: vars.fontSize.sm,
        cursor: "pointer",
        selectors: {
          "&::file-selector-button": {
            marginRight: space(3),
            paddingInline: space(3),
            height: space(8),
            border: `1px solid ${vars.color.borderStrong}`,
            borderRadius: vars.radius.sm,
            backgroundColor: vars.color.surface,
            color: vars.color.foreground,
            fontWeight: vars.fontWeight.medium,
            cursor: "pointer",
          },
          "&:hover:not(:disabled)::file-selector-button": {
            backgroundColor: vars.color.surfaceHover,
          },
        },
      },
    },
  },
  defaultVariants: { kind: "input" },
});

export const preview = style({
  display: "grid",
  gap: space(1),
  justifyItems: "start",
});

export const previewImage = style({
  maxWidth: "100%",
  maxHeight: "16rem",
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.md,
  backgroundColor: vars.color.surface,
  objectFit: "contain",
});

export const previewCaption = style({
  fontSize: vars.fontSize.xs,
  color: vars.color.muted,
});
