"use client";
import {
  TableThead as BaseTableThead,
  type TableTheadProps as BaseTableTheadProps,
  TableTbody as BaseTableTbody,
  type TableTbodyProps as BaseTableTbodyProps,
  TableTfoot as BaseTableTfoot,
  type TableTfootProps as BaseTableTfootProps,
  TableTr as BaseTableTr,
  type TableTrProps as BaseTableTrProps,
  TableTd as BaseTableTd,
  type TableTdProps as BaseTableTdProps,
  TableTh as BaseTableTh,
  type TableThProps as BaseTableThProps,
  TableCaption as BaseTableCaption,
  type TableCaptionProps as BaseTableCaptionProps,
  TableScrollContainer as BaseTableScrollContainer,
  type TableScrollContainerProps as BaseTableScrollContainerProps,
  Table as BaseTable,
  type TableProps as BaseTableProps,
  type MantineStyleProps,
} from "@mantine/core";

import type { Strict, StrictProps } from "./props.js";

/** The words of a cell can line up with those above and below, as numbers do at the end. */
type Aligned = Pick<MantineStyleProps, "ta">;
/** More attributes that HTML has left to CSS. */
type Old = "align" | "width" | "height";

export type TableTheadProps = StrictProps<BaseTableTheadProps>;
export const TableThead: Strict<typeof BaseTableThead, TableTheadProps> = BaseTableThead;
export type TableTbodyProps = StrictProps<BaseTableTbodyProps>;
export const TableTbody: Strict<typeof BaseTableTbody, TableTbodyProps> = BaseTableTbody;
export type TableTfootProps = StrictProps<BaseTableTfootProps>;
export const TableTfoot: Strict<typeof BaseTableTfoot, TableTfootProps> = BaseTableTfoot;
export type TableTrProps = StrictProps<BaseTableTrProps>;
export const TableTr: Strict<typeof BaseTableTr, TableTrProps> = BaseTableTr;
export type TableTdProps = StrictProps<Omit<BaseTableTdProps, Old>, Aligned>;
export const TableTd: Strict<typeof BaseTableTd, TableTdProps> = BaseTableTd;
export type TableThProps = StrictProps<Omit<BaseTableThProps, Old>, Aligned>;
export const TableTh: Strict<typeof BaseTableTh, TableThProps> = BaseTableTh;
export type TableCaptionProps = StrictProps<Omit<BaseTableCaptionProps, Old>, Aligned>;
export const TableCaption: Strict<typeof BaseTableCaption, TableCaptionProps> = BaseTableCaption;
export type TableScrollContainerProps = StrictProps<BaseTableScrollContainerProps>;
export const TableScrollContainer: Strict<typeof BaseTableScrollContainer, TableScrollContainerProps> =
  BaseTableScrollContainer;
type Parts = {
  Thead: typeof TableThead;
  Tbody: typeof TableTbody;
  Tfoot: typeof TableTfoot;
  Tr: typeof TableTr;
  Td: typeof TableTd;
  Th: typeof TableTh;
  Caption: typeof TableCaption;
  ScrollContainer: typeof TableScrollContainer;
};
export type TableProps = StrictProps<Omit<BaseTableProps, Old>>;
export const Table: Strict<typeof BaseTable, TableProps, Parts> = BaseTable;
