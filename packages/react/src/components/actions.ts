"use client";
import {
  ButtonGroup as BaseButtonGroup,
  type ButtonGroupProps as BaseButtonGroupProps,
  ActionIconGroup as BaseActionIconGroup,
  type ActionIconGroupProps as BaseActionIconGroupProps,
  CloseButton as BaseCloseButton,
  type CloseButtonProps as BaseCloseButtonProps,
} from "@mantine/core";

import type { Strict, StrictProps } from "./props.js";

export type ButtonGroupProps = StrictProps<BaseButtonGroupProps>;
export const ButtonGroup: Strict<typeof BaseButtonGroup, ButtonGroupProps> = BaseButtonGroup;
export type ActionIconGroupProps = StrictProps<BaseActionIconGroupProps>;
export const ActionIconGroup: Strict<typeof BaseActionIconGroup, ActionIconGroupProps> = BaseActionIconGroup;
export type CloseButtonProps = StrictProps<BaseCloseButtonProps>;
export const CloseButton = BaseCloseButton as Strict<typeof BaseCloseButton, CloseButtonProps>;
