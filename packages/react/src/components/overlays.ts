"use client";
import {
  ModalOverlay as BaseModalOverlay,
  type ModalOverlayProps as BaseModalOverlayProps,
  ModalContent as BaseModalContent,
  type ModalContentProps as BaseModalContentProps,
  ModalHeader as BaseModalHeader,
  type ModalHeaderProps as BaseModalHeaderProps,
  ModalTitle as BaseModalTitle,
  type ModalTitleProps as BaseModalTitleProps,
  ModalCloseButton as BaseModalCloseButton,
  type ModalCloseButtonProps as BaseModalCloseButtonProps,
  ModalBody as BaseModalBody,
  type ModalBodyProps as BaseModalBodyProps,
  DrawerOverlay as BaseDrawerOverlay,
  type DrawerOverlayProps as BaseDrawerOverlayProps,
  DrawerContent as BaseDrawerContent,
  type DrawerContentProps as BaseDrawerContentProps,
  DrawerHeader as BaseDrawerHeader,
  type DrawerHeaderProps as BaseDrawerHeaderProps,
  DrawerTitle as BaseDrawerTitle,
  type DrawerTitleProps as BaseDrawerTitleProps,
  DrawerCloseButton as BaseDrawerCloseButton,
  type DrawerCloseButtonProps as BaseDrawerCloseButtonProps,
  DrawerBody as BaseDrawerBody,
  type DrawerBodyProps as BaseDrawerBodyProps,
  MenuDropdown as BaseMenuDropdown,
  type MenuDropdownProps as BaseMenuDropdownProps,
  MenuItem as BaseMenuItem,
  type MenuItemProps as BaseMenuItemProps,
  MenuDivider as BaseMenuDivider,
  type MenuDividerProps as BaseMenuDividerProps,
  MenuLabel as BaseMenuLabel,
  type MenuLabelProps as BaseMenuLabelProps,
  PopoverDropdown as BasePopoverDropdown,
  type PopoverDropdownProps as BasePopoverDropdownProps,
} from "@mantine/core";

import type { Strict, StrictProps, Toned } from "./props.js";

export type ModalOverlayProps = StrictProps<BaseModalOverlayProps>;
export const ModalOverlay: Strict<typeof BaseModalOverlay, ModalOverlayProps> = BaseModalOverlay;
export type ModalContentProps = StrictProps<BaseModalContentProps>;
export const ModalContent: Strict<typeof BaseModalContent, ModalContentProps> = BaseModalContent;
export type ModalHeaderProps = StrictProps<BaseModalHeaderProps>;
export const ModalHeader: Strict<typeof BaseModalHeader, ModalHeaderProps> = BaseModalHeader;
export type ModalTitleProps = StrictProps<BaseModalTitleProps>;
export const ModalTitle: Strict<typeof BaseModalTitle, ModalTitleProps> = BaseModalTitle;
export type ModalCloseButtonProps = StrictProps<BaseModalCloseButtonProps>;
export const ModalCloseButton: Strict<typeof BaseModalCloseButton, ModalCloseButtonProps> = BaseModalCloseButton;
export type ModalBodyProps = StrictProps<BaseModalBodyProps>;
export const ModalBody: Strict<typeof BaseModalBody, ModalBodyProps> = BaseModalBody;
export type DrawerOverlayProps = StrictProps<BaseDrawerOverlayProps>;
export const DrawerOverlay: Strict<typeof BaseDrawerOverlay, DrawerOverlayProps> = BaseDrawerOverlay;
export type DrawerContentProps = StrictProps<BaseDrawerContentProps>;
export const DrawerContent: Strict<typeof BaseDrawerContent, DrawerContentProps> = BaseDrawerContent;
export type DrawerHeaderProps = StrictProps<BaseDrawerHeaderProps>;
export const DrawerHeader: Strict<typeof BaseDrawerHeader, DrawerHeaderProps> = BaseDrawerHeader;
export type DrawerTitleProps = StrictProps<BaseDrawerTitleProps>;
export const DrawerTitle: Strict<typeof BaseDrawerTitle, DrawerTitleProps> = BaseDrawerTitle;
export type DrawerCloseButtonProps = StrictProps<BaseDrawerCloseButtonProps>;
export const DrawerCloseButton: Strict<typeof BaseDrawerCloseButton, DrawerCloseButtonProps> = BaseDrawerCloseButton;
export type DrawerBodyProps = StrictProps<BaseDrawerBodyProps>;
export const DrawerBody: Strict<typeof BaseDrawerBody, DrawerBodyProps> = BaseDrawerBody;
export type MenuDropdownProps = StrictProps<BaseMenuDropdownProps>;
export const MenuDropdown: Strict<typeof BaseMenuDropdown, MenuDropdownProps> = BaseMenuDropdown;
export type MenuItemProps = StrictProps<BaseMenuItemProps, Toned>;
export const MenuItem = BaseMenuItem as Strict<typeof BaseMenuItem, MenuItemProps>;
export type MenuDividerProps = StrictProps<BaseMenuDividerProps>;
export const MenuDivider: Strict<typeof BaseMenuDivider, MenuDividerProps> = BaseMenuDivider;
export type MenuLabelProps = StrictProps<BaseMenuLabelProps>;
export const MenuLabel: Strict<typeof BaseMenuLabel, MenuLabelProps> = BaseMenuLabel;
export type PopoverDropdownProps = StrictProps<BasePopoverDropdownProps>;
export const PopoverDropdown: Strict<typeof BasePopoverDropdown, PopoverDropdownProps> = BasePopoverDropdown;
