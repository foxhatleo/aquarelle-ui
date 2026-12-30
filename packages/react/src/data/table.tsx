"use client";
import { Group } from "@mantine/core";
import { useMergedRef } from "@mantine/hooks";
import { useId, useMemo, useState, type ReactNode } from "react";

import { FailureMessage } from "../patterns/failure-message.js";
import { ScrollRegion } from "../patterns/scroll-region.js";
import { useLabels, useLocale } from "../provider/localization.js";
import { Button } from "../state/actions.js";
import { useControllable, type Ownership } from "../state/model.js";
import { headedBy, rootProps, splitAria, type RootProps } from "../state/root.js";
import { TableBody } from "./body.js";
import { useKeptFocus } from "./focus.js";
import { TableHead } from "./head.js";
import { englishLabels, type TableLabels } from "./labels.js";
import { initialQuery, queryRows, type Column, type TableResult, type TableQuery } from "./query.js";
import { SelectionBar } from "./selection.js";
import { useTapGuard } from "./taps.js";
import { CollectionToolbar } from "./toolbar.js";

export type DataTableProps<T> = Ownership<TableQuery, "query", "defaultQuery"> &
  Ownership<readonly string[], "selection", "defaultSelection"> &
  RootProps<HTMLDivElement> & {
    /** The title above the table, which also names it. */
    caption: string;
    /**
     * What each column shows and how it sorts. Keep this list and `rows` the same objects between renders, because new
     * ones are searched and sorted again.
     */
    columns: readonly Column<T>[];
    /** A stable ID for each row. Selection depends on it. */
    getId: (row: T) => string;
    /**
     * The number of rows on a page.
     * @default 10
     */
    pageSize?: number;
    /** The search, order and page when the application owns them. */
    query?: TableQuery;
    /**
     * The search, order and page to start with.
     * @default initialQuery
     */
    defaultQuery?: TableQuery;
    /** Runs when a reader searches, sorts or changes the page. */
    onQueryChange?: (next: TableQuery) => void;
    /** The IDs of the selected rows when the application owns them. */
    selection?: readonly string[];
    /**
     * The IDs of the rows selected at the start.
     * @default []
     */
    defaultSelection?: readonly string[];
    /** Runs with the IDs of all selected rows, including those on other pages. */
    onSelectionChange?: (ids: readonly string[]) => void;
    /** Names the checkbox of a row, such as "Select North Jetty". Rows can only be selected when it is set. */
    rowLabel?: (row: T) => string;
    /** The IDs of every row that matches an external query, for Select all. Leave it out unless you know them all. */
    matchIds?: readonly string[];
    /** Actions for the selected rows, shown while there are any. Call `clear` to empty the selection. */
    renderBulk?: (ids: readonly string[], clear: () => void) => ReactNode;
    /** Controls beside the search field. */
    filters?: ReactNode;
    /** The language that sorts and searches local rows. Defaults to the provider's `locale`. */
    locale?: string;
    /**
     * Search local rows for accents as typed. Otherwise "cafe" also finds "café".
     * @default false
     */
    matchAccents?: boolean;
    /** Replace the provider's labels for this table. */
    labels?: TableLabels;
    /** Shown below the headers when there are no rows and no search term, instead of `labels.empty`. */
    emptyState?: ReactNode;
    /**
     * True while the next rows load. Keep passing the previous ones: they stay in place, muted and without selection.
     * No rows and no `total` means a first load, which reserves space for them.
     * @default false
     */
    pending?: boolean;
    /** Shown below the column headers instead of the rows. */
    error?: ReactNode;
    /** All rows. The table searches, sorts and pages them itself. Pass either these or `result`. */
    rows?: readonly T[];
    /** One page of a query that you run yourself, instead of `rows`. */
    result?: TableResult<T>;
  } & ({ rows: readonly T[]; result?: never } | { rows?: never; result: TableResult<T> });
export function DataTable<T>({
  caption,
  columns,
  getId,
  rowLabel,
  matchIds,
  rows,
  result,
  pageSize = 10,
  query,
  defaultQuery,
  onQueryChange,
  selection,
  defaultSelection,
  onSelectionChange,
  filters,
  emptyState,
  renderBulk,
  pending = false,
  error,
  labels: own,
  locale: ownLocale,
  matchAccents = false,
  ref,
  ...rest
}: DataTableProps<T>) {
  const provided = useLocale();
  const english = useMemo(() => englishLabels(provided), [provided]);
  const labels = useLabels("dataTable", english, own);
  const locale = ownLocale ?? provided;
  const [state, set] = useControllable(query, defaultQuery ?? initialQuery, onQueryChange);
  const [chosen, select] = useControllable(selection, defaultSelection ?? [], onSelectionChange);
  const size = Math.max(1, Math.floor(pageSize) || 1);
  const { search: typed, page: asked } = state;
  const { id: sortId, direction } = state.sort ?? {};
  // Choosing a row must not sort the whole collection again. A query can be a new object each time, so compare its parts.
  const local = useMemo(() => {
    if (!rows) return null;
    const order = sortId !== undefined && direction ? { id: sortId, direction } : null;
    return queryRows(rows, columns, { search: typed, page: asked, sort: order }, size, { locale, matchAccents });
  }, [rows, columns, typed, asked, sortId, direction, size, locale, matchAccents]);
  const visible = error ? [] : (local?.rows ?? result?.rows ?? []);
  const page = local?.page ?? Math.max(1, Math.floor(state.page) || 1),
    pages = local?.pages ?? Math.max(1, Math.ceil((result?.total ?? 0) / size));
  const total = local?.total ?? result?.total ?? 0;
  const matches = rowLabel && (local?.matches.map(getId) ?? matchIds);
  const selected = new Set(chosen);
  const ids = visible.map(getId);
  const checked = ids.filter((id) => selected.has(id)).length;
  const hidden = selected.size - checked;
  // Rows that a filter excludes, or a known total of zero, make an empty result. It stays one while the next loads.
  // A page past the end has no rows either, but its total says that there are some.
  const known = rows ? rows.length > 0 : result?.total !== undefined;
  const empty = !error && !visible.length && !total && (!pending || known);
  const skeletons = pending && !error && !visible.length && !empty ? Math.min(size, 10, total || 10) : 0;
  const ready = !pending && !error;
  // An external result still answers the previous search while the next one loads.
  const [answered, answer] = useState(state.search);
  if (ready && answered !== state.search) answer(state.search);
  const term = (rows ? state.search : answered).trim();
  function toggle(keys: readonly string[], add: boolean) {
    const next = new Set(selected);
    for (const id of keys) {
      if (add) next.add(id);
      else next.delete(id);
    }
    select([...next]);
  }
  const title = useId();
  const [aria, attributes] = splitAria(rest);
  const { root, onBulkFocus, ...focus } = useKeptFocus(chosen.length, !ready && chosen.length > 0);
  const merged = useMergedRef(root, ref);
  const guard = useTapGuard(".aq-bulk");
  // The third press gives back the original order.
  function sort({ id }: Column<T>) {
    const last = state.sort?.id === id ? state.sort.direction : null;
    const next = last === "ascending" ? "descending" : last ? null : "ascending";
    set({ ...state, page: 1, sort: next && { id, direction: next } });
  }
  return (
    <div {...rootProps("aq-collection", attributes)} ref={merged} onClickCapture={guard} {...focus}>
      <CollectionToolbar
        label={labels.search}
        search={state.search}
        onSearchChange={(search) => set({ ...state, page: 1, search })}
      >
        {filters}
      </CollectionToolbar>
      <div className="aq-collection-head">
        <div id={title} className="aq-table-caption">
          {caption}
        </div>
        <output>{!error && <bdi>{pending ? labels.loading : labels.count(total)}</bdi>}</output>
      </div>
      <ScrollRegion label={caption}>
        <table className="aq-table aq-tabular" {...headedBy(title, aria)} aria-busy={pending}>
          <TableHead
            columns={columns}
            sort={state.sort}
            onSort={empty && !term ? undefined : sort}
            selectPage={
              rowLabel && {
                label: labels.page,
                locked: pending || !ids.length,
                checked: !!ids.length && checked === ids.length,
                indeterminate: checked > 0 && checked < ids.length,
                onToggle: (add) => toggle(ids, add),
              }
            }
          />
          <TableBody
            columns={columns}
            getId={getId}
            rowLabel={rowLabel}
            rows={visible}
            selected={selected}
            stale={pending}
            skeletons={skeletons}
            onToggle={(id, add) => toggle([id], add)}
          />
        </table>
      </ScrollRegion>
      {empty && (
        <div className="aq-collection-message">
          {term ? (
            <>
              <span dir="auto">{labels.noMatches(term)}</span>
              <Button size="xs" variant="subtle" onClick={() => set({ ...state, page: 1, search: "" })}>
                {labels.resetSearch}
              </Button>
            </>
          ) : (
            (emptyState ?? labels.empty)
          )}
        </div>
      )}
      {error && <FailureMessage>{error}</FailureMessage>}
      {(pages > 1 || page > 1) && (
        <Group gap="xs">
          <Button
            size="xs"
            variant="default"
            {...(pending || page <= 1 ? { "data-disabled": true } : {})}
            aria-disabled={pending || page <= 1}
            onClick={() => {
              if (!pending && page > 1) set({ ...state, page: Math.min(pages, page - 1) });
            }}
          >
            {labels.previous}
          </Button>
          <output dir="auto">{labels.position(page, known ? pages : Math.max(page, pages))}</output>
          <Button
            size="xs"
            variant="default"
            {...(pending || page >= pages ? { "data-disabled": true } : {})}
            aria-disabled={pending || page >= pages}
            onClick={() => {
              if (!pending && page < pages) set({ ...state, page: page + 1 });
            }}
          >
            {labels.next}
          </Button>
        </Group>
      )}
      {rowLabel && (
        <SelectionBar
          chosen={chosen}
          matches={matches}
          hidden={error || skeletons ? 0 : hidden}
          ready={ready}
          labels={labels}
          onSelect={(keys) => toggle(keys, true)}
          onClear={() => select([])}
          onFocusCapture={onBulkFocus}
          renderBulk={renderBulk}
        />
      )}
    </div>
  );
}
