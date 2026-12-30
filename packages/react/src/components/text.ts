"use client";
import {
  Text as BaseText,
  type TextProps as BaseTextProps,
  Title as BaseTitle,
  type TitleProps as BaseTitleProps,
  Anchor as BaseAnchor,
  type AnchorProps as BaseAnchorProps,
  ListItem as BaseListItem,
  type ListItemProps as BaseListItemProps,
  List as BaseList,
  type ListProps as BaseListProps,
  UnstyledButton as BaseUnstyledButton,
  type UnstyledButtonProps as BaseUnstyledButtonProps,
  Code as BaseCode,
  type CodeProps as BaseCodeProps,
  Kbd as BaseKbd,
  type KbdProps as BaseKbdProps,
  Blockquote as BaseBlockquote,
  type BlockquoteProps as BaseBlockquoteProps,
  VisuallyHidden as BaseVisuallyHidden,
  type VisuallyHiddenProps as BaseVisuallyHiddenProps,
} from "@mantine/core";

import type { LayoutProps, Strict, StrictProps } from "./props.js";

export type TextProps = LayoutProps<Omit<BaseTextProps, "variant">>;
export const Text = BaseText as Strict<typeof BaseText, TextProps>;
export type TitleProps = LayoutProps<BaseTitleProps>;
export const Title: Strict<typeof BaseTitle, TitleProps> = BaseTitle;
export type AnchorProps = LayoutProps<Omit<BaseAnchorProps, "variant">>;
export const Anchor = BaseAnchor as Strict<typeof BaseAnchor, AnchorProps>;
export type ListItemProps = LayoutProps<BaseListItemProps>;
export const ListItem: Strict<typeof BaseListItem, ListItemProps> = BaseListItem;
export type ListProps = LayoutProps<BaseListProps>;
export const List: Strict<typeof BaseList, ListProps, { Item: typeof ListItem }> = BaseList;
export type UnstyledButtonProps = LayoutProps<BaseUnstyledButtonProps>;
export const UnstyledButton = BaseUnstyledButton as Strict<typeof BaseUnstyledButton, UnstyledButtonProps>;
export type CodeProps = StrictProps<BaseCodeProps>;
export const Code: Strict<typeof BaseCode, CodeProps> = BaseCode;
export type KbdProps = StrictProps<BaseKbdProps>;
export const Kbd: Strict<typeof BaseKbd, KbdProps> = BaseKbd;
export type BlockquoteProps = StrictProps<BaseBlockquoteProps>;
export const Blockquote: Strict<typeof BaseBlockquote, BlockquoteProps> = BaseBlockquote;
export type VisuallyHiddenProps = StrictProps<BaseVisuallyHiddenProps>;
export const VisuallyHidden: Strict<typeof BaseVisuallyHidden, VisuallyHiddenProps> = BaseVisuallyHidden;
