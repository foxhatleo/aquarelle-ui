"use client";
import {
  ActionIcon as BaseActionIcon,
  type ActionIconProps as BaseActionIconProps,
  Button as BaseButton,
  type ButtonProps as BaseButtonProps,
  useProps,
} from "@mantine/core";
import type { ElementType, MouseEvent, ReactNode } from "react";

import type { ActionIconGroup, ButtonGroup } from "../components/actions.js";
import type { Strict, StrictProps, Toned } from "../components/props.js";
import { withStatics } from "./statics.js";

interface Props {
  loading?: boolean;
  disabled?: boolean;
  component?: ElementType;
  renderRoot?: (props: Record<string, unknown>) => ReactNode;
}

function block(event: MouseEvent) {
  // Also stops submission, including Enter in a field, which clicks the submit button.
  event.preventDefault();
  event.stopPropagation();
}
/** Mantine disables a loading button, which drops keyboard focus. Keep it focusable, busy and without effect. */
function whileLoading(props: Props): Props {
  const { loading, disabled, component: Root = "button", renderRoot } = props;
  if (!loading || disabled) return props;
  return {
    ...props,
    "aria-busy": true,
    "aria-disabled": true,
    onClick: block,
    // A disabled button gets no keys. A menu or list that this button opens would otherwise still react to them.
    onKeyDown: undefined,
    // The same element type as before, so React keeps the focused element.
    renderRoot: (root) => {
      const enabled = { ...root, disabled: undefined };
      return renderRoot ? renderRoot(enabled) : <Root {...enabled} />;
    },
  } as Props;
}

const PlainButton = BaseButton as (props: Props) => ReactNode;
function LoadingButton(props: Props) {
  return <PlainButton {...whileLoading(useProps("Button", null, props))} />;
}
export type ButtonProps = StrictProps<BaseButtonProps, Toned>;
type AnyButton = Strict<typeof BaseButton, ButtonProps, { Group: typeof ButtonGroup }>;
export const Button: AnyButton = /* @__PURE__ */ withStatics(LoadingButton, BaseButton) as unknown as AnyButton;

const PlainActionIcon = BaseActionIcon as (props: Props) => ReactNode;
function LoadingActionIcon(props: Props) {
  return <PlainActionIcon {...whileLoading(useProps("ActionIcon", null, props))} />;
}
export type ActionIconProps = StrictProps<BaseActionIconProps, Toned>;
type AnyActionIcon = Strict<typeof BaseActionIcon, ActionIconProps, { Group: typeof ActionIconGroup }>;
export const ActionIcon: AnyActionIcon = /* @__PURE__ */ withStatics(
  LoadingActionIcon,
  BaseActionIcon,
) as unknown as AnyActionIcon;
