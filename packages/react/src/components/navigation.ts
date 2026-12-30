"use client";
import {
  TabsTab as BaseTabsTab,
  type TabsTabProps as BaseTabsTabProps,
  TabsPanel as BaseTabsPanel,
  type TabsPanelProps as BaseTabsPanelProps,
  Breadcrumbs as BaseBreadcrumbs,
  type BreadcrumbsProps as BaseBreadcrumbsProps,
  Pagination as BasePagination,
  type PaginationProps as BasePaginationProps,
  StepperStep as BaseStepperStep,
  type StepperStepProps as BaseStepperStepProps,
} from "@mantine/core";

import type { Colored, Strict, StrictProps } from "./props.js";

export type TabsTabProps = StrictProps<BaseTabsTabProps>;
export const TabsTab: Strict<typeof BaseTabsTab, TabsTabProps> = BaseTabsTab;
export type TabsPanelProps = StrictProps<BaseTabsPanelProps>;
export const TabsPanel: Strict<typeof BaseTabsPanel, TabsPanelProps> = BaseTabsPanel;
export type BreadcrumbsProps = StrictProps<BaseBreadcrumbsProps>;
export const Breadcrumbs: Strict<typeof BaseBreadcrumbs, BreadcrumbsProps> = BaseBreadcrumbs;
export type PaginationProps = StrictProps<Omit<BasePaginationProps, "gap">>;
export const Pagination = BasePagination as Strict<typeof BasePagination, PaginationProps>;
export type StepperStepProps = StrictProps<BaseStepperStepProps, Colored>;
export const StepperStep: Strict<typeof BaseStepperStep, StepperStepProps> = BaseStepperStep;
