"use client";
import type { Accent } from "@aquarelle-ui/tokens";
import {
  Accordion as BaseAccordion,
  type AccordionProps as BaseAccordionProps,
  Badge as BaseBadge,
  type BadgeProps as BaseBadgeProps,
  AvatarGroup as BaseAvatarGroup,
  type AvatarGroupProps as BaseAvatarGroupProps,
  Avatar as BaseAvatar,
  type AvatarProps as BaseAvatarProps,
  Indicator as BaseIndicator,
  type IndicatorProps as BaseIndicatorProps,
  TimelineItem as BaseTimelineItem,
  type TimelineItemProps as BaseTimelineItemProps,
  Timeline as BaseTimeline,
  type TimelineProps as BaseTimelineProps,
  ProgressLabel as BaseProgressLabel,
  type ProgressLabelProps as BaseProgressLabelProps,
  Loader as BaseLoader,
  type LoaderProps as BaseLoaderProps,
  Skeleton as BaseSkeleton,
  type SkeletonProps as BaseSkeletonProps,
  LoadingOverlay as BaseLoadingOverlay,
  type LoadingOverlayProps as BaseLoadingOverlayProps,
  AccordionItem as BaseAccordionItem,
  type AccordionItemProps as BaseAccordionItemProps,
  AccordionControl as BaseAccordionControl,
  type AccordionControlProps as BaseAccordionControlProps,
  AccordionPanel as BaseAccordionPanel,
  type AccordionPanelProps as BaseAccordionPanelProps,
} from "@mantine/core";
import type { ReactNode } from "react";

import type { Tone } from "../theme/tones.js";
import type { Colored, Members, Strict, StrictProps } from "./props.js";

export type BadgeProps = StrictProps<BaseBadgeProps, Colored>;
export const Badge = BaseBadge as Strict<typeof BaseBadge, BadgeProps>;
export type AvatarGroupProps = StrictProps<BaseAvatarGroupProps>;
export const AvatarGroup: Strict<typeof BaseAvatarGroup, AvatarGroupProps> = BaseAvatarGroup;
export interface Initialed {
  /**
   * An accent tells people apart, and `initials` picks one that stays the same for each `name`. A tone gives the avatar a
   * meaning. Without it, the avatar is neutral.
   * @default undefined
   */
  color?: Tone | Accent | "initials";
}
export type AvatarProps = StrictProps<BaseAvatarProps, Initialed>;
export const Avatar = BaseAvatar as Strict<typeof BaseAvatar, AvatarProps, { Group: typeof AvatarGroup }>;
export type IndicatorProps = StrictProps<BaseIndicatorProps, Colored>;
export const Indicator: Strict<typeof BaseIndicator, IndicatorProps> = BaseIndicator;
export type TimelineItemProps = StrictProps<BaseTimelineItemProps, Colored>;
export const TimelineItem: Strict<typeof BaseTimelineItem, TimelineItemProps> = BaseTimelineItem;
export type TimelineProps = StrictProps<BaseTimelineProps, Colored>;
export const Timeline: Strict<typeof BaseTimeline, TimelineProps, { Item: typeof TimelineItem }> = BaseTimeline;
export type ProgressLabelProps = StrictProps<BaseProgressLabelProps>;
export const ProgressLabel: Strict<typeof BaseProgressLabel, ProgressLabelProps> = BaseProgressLabel;
export type LoaderProps = StrictProps<BaseLoaderProps, Colored>;
export const Loader: Strict<typeof BaseLoader, LoaderProps> = BaseLoader;
export type SkeletonProps = StrictProps<BaseSkeletonProps>;
export const Skeleton: Strict<typeof BaseSkeleton, SkeletonProps> = BaseSkeleton;
export type LoadingOverlayProps = StrictProps<BaseLoadingOverlayProps>;
export const LoadingOverlay: Strict<typeof BaseLoadingOverlay, LoadingOverlayProps> = BaseLoadingOverlay;
export type AccordionItemProps = StrictProps<BaseAccordionItemProps>;
export const AccordionItem: Strict<typeof BaseAccordionItem, AccordionItemProps> = BaseAccordionItem;
export type AccordionControlProps = StrictProps<BaseAccordionControlProps>;
export const AccordionControl: Strict<typeof BaseAccordionControl, AccordionControlProps> = BaseAccordionControl;
export type AccordionPanelProps = StrictProps<BaseAccordionPanelProps>;
export const AccordionPanel: Strict<typeof BaseAccordionPanel, AccordionPanelProps> = BaseAccordionPanel;
export type AccordionProps<Multiple extends boolean = false> = StrictProps<BaseAccordionProps<Multiple>>;
type AccordionParts = { Item: typeof AccordionItem; Control: typeof AccordionControl; Panel: typeof AccordionPanel };
export const Accordion: (<Multiple extends boolean = false>(props: AccordionProps<Multiple>) => ReactNode) &
  Members<typeof BaseAccordion, AccordionProps, keyof AccordionParts> &
  AccordionParts = BaseAccordion;
