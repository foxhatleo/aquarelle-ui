"use client";
import {
  Portal as BasePortal,
  type PortalProps as BasePortalProps,
  Box as BaseBox,
  type BoxProps as BaseBoxProps,
  Stack as BaseStack,
  type StackProps as BaseStackProps,
  Group as BaseGroup,
  type GroupProps as BaseGroupProps,
  Flex as BaseFlex,
  type FlexProps as BaseFlexProps,
  GridCol as BaseGridCol,
  type GridColProps as BaseGridColProps,
  Grid as BaseGrid,
  type GridProps as BaseGridProps,
  SimpleGrid as BaseSimpleGrid,
  type SimpleGridProps as BaseSimpleGridProps,
  Container as BaseContainer,
  type ContainerProps as BaseContainerProps,
  Center as BaseCenter,
  type CenterProps as BaseCenterProps,
  AspectRatio as BaseAspectRatio,
  type AspectRatioProps as BaseAspectRatioProps,
  Paper as BasePaper,
  type PaperProps as BasePaperProps,
  CardSection as BaseCardSection,
  type CardSectionProps as BaseCardSectionProps,
  Card as BaseCard,
  type CardProps as BaseCardProps,
  Divider as BaseDivider,
  type DividerProps as BaseDividerProps,
  BackgroundImage as BaseBackgroundImage,
  type BackgroundImageProps as BaseBackgroundImageProps,
  Image as BaseImage,
  type ImageProps as BaseImageProps,
  ScrollArea as BaseScrollArea,
  type ScrollAreaProps as BaseScrollAreaProps,
} from "@mantine/core";

import type { Call, LayoutProps, Strict, StrictProps } from "./props.js";

export type BoxProps = LayoutProps<BaseBoxProps>;
export const Box = BaseBox as Call<{ defaultComponent: "div" }, BoxProps>;
export type StackProps = LayoutProps<BaseStackProps>;
export const Stack: Strict<typeof BaseStack, StackProps> = BaseStack;
export type GroupProps = LayoutProps<BaseGroupProps>;
export const Group: Strict<typeof BaseGroup, GroupProps> = BaseGroup;
export type FlexProps = LayoutProps<BaseFlexProps>;
export const Flex = BaseFlex as Strict<typeof BaseFlex, FlexProps>;
export type GridColProps = LayoutProps<BaseGridColProps>;
export const GridCol: Strict<typeof BaseGridCol, GridColProps> = BaseGridCol;
export type GridProps = LayoutProps<BaseGridProps>;
export const Grid: Strict<typeof BaseGrid, GridProps, { Col: typeof GridCol }> = BaseGrid;
export type SimpleGridProps = LayoutProps<BaseSimpleGridProps>;
export const SimpleGrid: Strict<typeof BaseSimpleGrid, SimpleGridProps> = BaseSimpleGrid;
export type ContainerProps = LayoutProps<BaseContainerProps>;
export const Container: Strict<typeof BaseContainer, ContainerProps> = BaseContainer;
export type CenterProps = LayoutProps<BaseCenterProps>;
export const Center = BaseCenter as Strict<typeof BaseCenter, CenterProps>;
export type AspectRatioProps = LayoutProps<BaseAspectRatioProps>;
export const AspectRatio: Strict<typeof BaseAspectRatio, AspectRatioProps> = BaseAspectRatio;
interface Raised {
  /**
   * How far the paper lies above the page. Keep it for a surface that covers others.
   * @default undefined
   */
  shadow?: "sm" | "md" | "lg";
}
export type PaperProps = LayoutProps<BasePaperProps, Raised>;
export const Paper = BasePaper as Strict<typeof BasePaper, PaperProps>;
export type CardSectionProps = LayoutProps<BaseCardSectionProps>;
export const CardSection = BaseCardSection as Strict<typeof BaseCardSection, CardSectionProps>;
export type CardProps = StrictProps<BaseCardProps>;
export const Card = BaseCard as Strict<typeof BaseCard, CardProps, { Section: typeof CardSection }>;
export type DividerProps = StrictProps<Omit<BaseDividerProps, "size">>;
export const Divider: Strict<typeof BaseDivider, DividerProps> = BaseDivider;
export type BackgroundImageProps = StrictProps<BaseBackgroundImageProps>;
export const BackgroundImage = BaseBackgroundImage as Strict<typeof BaseBackgroundImage, BackgroundImageProps>;
export type ImageProps = StrictProps<BaseImageProps>;
export const Image = BaseImage as Strict<typeof BaseImage, ImageProps>;
export type ScrollAreaProps = StrictProps<BaseScrollAreaProps>;
export const ScrollArea: Strict<typeof BaseScrollArea, ScrollAreaProps> = BaseScrollArea;
export type PortalProps = StrictProps<BasePortalProps>;
export const Portal: Strict<typeof BasePortal, PortalProps> = BasePortal;
