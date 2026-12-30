import {
  type ActionIcon,
  type ActionIconGroup,
  type ActionIconGroupSection,
  type Anchor,
  type Button,
  type ButtonGroup,
  type ButtonGroupSection,
  type CloseButton,
  type Group,
  getSize,
} from "@mantine/core";
import { createElement, type CSSProperties } from "react";

import { XBold } from "../icons/phosphor.js";
import { type Labels, primary, step } from "./shared.js";

const cross = createElement(XBold, {
  style: { width: "var(--cb-icon-size, 1em)", height: "var(--cb-icon-size, 1em)" },
});
const groupSection = {
  defaultProps: { variant: "light" },
  classNames: { groupSection: "aq-group-value aq-tabular" },
} as const;

/** As high as a Button of the same size, or a little lower than the field around it. The sizes with `input-` are the same. */
function height(size: unknown) {
  const value = getSize(String(size).replace("input-", ""), "aq-control")!;
  return value.startsWith("var(--aq-control-") ? `min(${value} * var(--mantine-scale), var(--aq-fit, 99rem))` : value;
}

/**
 * The sides of a Button and of a value between two of them. A compact one has half the sides of its size. The smallest
 * takes those of the next, or it would look cramped. A touch screen gives all of them the same sides.
 */
function sides(size: string | number) {
  const name = String(size).replace("compact-", "");
  if (name === size) return step("control-padding", name);
  return step("control-padding", name === "xs" ? "sm" : name)?.replace(/var\S+/, "var(--aq-compact-sides, $& / 2)");
}

export function actions(labels: Labels) {
  const close = { "aria-label": labels.close ?? "Close", size: "sm", icon: cross };
  return {
    // Most rows hold a few actions that belong together.
    Group: { defaultProps: { gap: "sm" } } satisfies Parameters<typeof Group.extend>[0],
    ButtonGroup: {
      // A group with its own width must still shrink to leave room for its neighbours.
      classNames: (_, props) => ({
        group: `aq-control-group aq-button-group${props.w === undefined ? " aq-button-group-auto" : ""}`,
      }),
    } satisfies Parameters<typeof ButtonGroup.extend>[0],
    ActionIconGroup: { classNames: { group: "aq-control-group" } } satisfies Parameters<
      typeof ActionIconGroup.extend
    >[0],
    ButtonGroupSection: {
      ...groupSection,
      // The same sides as the buttons around it.
      vars: (_, { size = "sm" }) => ({ groupSection: { "--section-padding-x": sides(size) } }),
    } satisfies Parameters<typeof ButtonGroupSection.extend>[0],
    ActionIconGroupSection: groupSection satisfies Parameters<typeof ActionIconGroupSection.extend>[0],
    Button: {
      classNames: (theme, props) => ({
        root: primary(theme, props) ? "aq-button aq-primary" : "aq-button",
        label: "aq-button-label",
        inner: "aq-button-inner",
      }),
      vars: (_, { size = "sm" }) => ({
        root: {
          "--button-height": size === "compact-xs" ? "var(--aq-control-compact-xs)" : step("control", size),
          "--button-padding-x": sides(size),
        },
      }),
      // Mantine centres the loader only in its transition, which reduced motion removes.
      styles: {
        loader: { transform: "translate(-50%, calc(-50% + 1px))" },
        // The room between an icon and the label. A small button has less of it beside the icon.
        section: { "--mantine-spacing-xs": "min(var(--aq-space-xs), var(--button-padding-x) / 1.5)" } as CSSProperties,
      },
    } satisfies Parameters<typeof Button.extend>[0],
    // With an icon of 1em it needs no other size. The stylesheet makes the icon fit the button.
    ActionIcon: {
      defaultProps: { size: "sm" },
      vars: (_, { size }) => ({ root: { "--ai-size": height(size) } }),
      classNames: (theme, props) => ({ root: primary(theme, props) ? "aq-action aq-primary" : "aq-action" }),
    } satisfies Parameters<typeof ActionIcon.extend>[0],
    // The crosses of a dialog, an alert and a pill pass through here too. The transparent ones of the last two are part
    // of a small box, so they do not get the smallest width and height of an icon button on touch.
    CloseButton: {
      defaultProps: close,
      classNames: (_, { variant }) => ({
        root: variant === "transparent" ? "aq-close" : "aq-close aq-action aq-hover",
      }),
      vars: (_, { size }) => ({ root: { "--cb-size": height(size) } }),
    } satisfies Parameters<typeof CloseButton.extend>[0],
    // Mantine has no such size. The stylesheet gives it a meaning, because a link stands in text of any size.
    Anchor: {
      defaultProps: { underline: "always", size: "inherit" },
      classNames: { root: "aq-anchor" },
    } satisfies Parameters<typeof Anchor.extend>[0],
  };
}
