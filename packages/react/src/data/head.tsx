"use client";
import { CaretDownBold, CaretUpBold, CaretUpDownBold } from "../icons/phosphor.js";
import { cellLayout, SelectBox } from "./body.js";
import type { Column, TableQuery } from "./query.js";

const carets = { ascending: CaretUpBold, descending: CaretDownBold, none: CaretUpDownBold };

interface TableHeadProps<T> {
  columns: readonly Column<T>[];
  sort: TableQuery["sort"];
  /** Left out when there is nothing to sort. The columns then show plain names. */
  onSort: ((column: Column<T>) => void) | undefined;
  /** The checkbox that selects the page. */
  selectPage: Parameters<typeof SelectBox>[0] | undefined;
}
export function TableHead<T>({ columns, sort, onSort, selectPage }: TableHeadProps<T>) {
  return (
    <thead>
      <tr>
        {selectPage && (
          <th scope="col" className="aq-select-column aq-heading-cell">
            <SelectBox {...selectPage} />
          </th>
        )}
        {columns.map((column) => {
          const direction = sort?.id === column.id ? sort.direction : undefined;
          const { width } = column;
          const Caret = carets[direction ?? "none"];
          return (
            <th
              key={column.id}
              scope="col"
              className="aq-heading-cell"
              aria-sort={direction}
              {...cellLayout(column)}
              style={width ? { inlineSize: width, minInlineSize: width } : undefined}
            >
              {column.sortable && onSort ? (
                <button type="button" onClick={() => onSort(column)}>
                  {column.label}
                  <Caret data-sorted={direction} />
                </button>
              ) : (
                column.label
              )}
            </th>
          );
        })}
      </tr>
    </thead>
  );
}
