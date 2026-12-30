"use client";
import { Skeleton } from "@mantine/core";

import { Checkbox } from "../state/inputs.js";
import { textOf, type Column } from "./query.js";

interface SelectBoxProps {
  label: string;
  checked: boolean;
  indeterminate?: boolean;
  /** Keeps keyboard focus, unlike `disabled`, so a reader does not lose their place while rows load. */
  locked: boolean;
  onToggle: (add: boolean) => void;
}
export function SelectBox({ label, checked, indeterminate = false, locked, onToggle }: SelectBoxProps) {
  return (
    <Checkbox
      aria-label={label}
      aria-disabled={locked}
      checked={checked}
      indeterminate={indeterminate}
      // Canceling the click also restores the indeterminate mark, which the browser removes first.
      onClick={(event) => {
        if (locked) event.preventDefault();
      }}
      onChange={(event) => {
        if (!locked) onToggle(event.currentTarget.checked);
      }}
    />
  );
}

/** Shared by the header and the cells of a column. */
export const cellLayout = <T,>({ align, nowrap }: Column<T>) => ({
  "data-align": align === "end" ? align : undefined,
  "data-nowrap": nowrap || undefined,
});

interface TableBodyProps<T> {
  columns: readonly Column<T>[];
  getId: (row: T) => string;
  rowLabel: ((row: T) => string) | undefined;
  rows: readonly T[];
  selected: ReadonlySet<string>;
  /** The rows belong to an earlier query. */
  stale: boolean;
  /** Rows to reserve before the first ones arrive. */
  skeletons: number;
  onToggle: (id: string, add: boolean) => void;
}
export function TableBody<T>(props: TableBodyProps<T>) {
  const { columns, getId, rowLabel, rows, selected, stale, skeletons, onToggle } = props;
  const named = columns.some((column) => column.rowHeader);
  return (
    <tbody data-stale={stale || undefined}>
      {Array.from({ length: skeletons }, (_, index) => (
        <tr key={"loading-" + index} aria-hidden>
          {Array.from({ length: columns.length + Number(!!rowLabel) }, (_cell, cell) => (
            <td key={cell}>
              <Skeleton h="1lh" />
            </td>
          ))}
        </tr>
      ))}
      {rows.map((row) => {
        const id = getId(row);
        return (
          <tr key={id} data-selected={selected.has(id) || undefined}>
            {rowLabel && (
              <td className="aq-select-column">
                <SelectBox
                  label={rowLabel(row)}
                  checked={selected.has(id)}
                  locked={stale}
                  onToggle={(add) => onToggle(id, add)}
                />
              </td>
            )}
            {columns.map((column, index) => {
              const { render, value, rowHeader = !named && index === 0 } = column;
              const shared = {
                ...cellLayout(column),
                children: render ? render(row) : <bdi>{textOf(value(row))}</bdi>,
              };
              return rowHeader ? <th key={column.id} scope="row" {...shared} /> : <td key={column.id} {...shared} />;
            })}
          </tr>
        );
      })}
    </tbody>
  );
}
