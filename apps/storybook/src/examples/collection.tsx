import { Button, Stack } from "@aquarelle-ui/react";
import {
  DataTable,
  type Column,
  type DataTableProps,
  type TableQuery,
  initialQuery,
  useLatestQuery,
  queryRows,
} from "@aquarelle-ui/react/data";
import { NotificationQueue, type NotificationHandle } from "@aquarelle-ui/react/feedback";
import { useMemo, useRef, useState } from "react";
const stations = ["North Jetty", "Salt Marsh", "South Pier", "South Lock", "West Sound", "Old Harbour"].map(
  (name, index) => ({ name, id: String(index), depth: [16, 9, 28, 21, 12, 26][index] ?? 0 }),
);
type Station = (typeof stations)[number];
const columns: Column<Station>[] = [
  { id: "name", label: "Station", value: (s) => s.name, sortable: true },
  { id: "depth", label: "Depth (cm)", value: (s) => s.depth, sortable: true, align: "end", width: "8rem" },
];
const shared = {
  caption: "Channel survey",
  columns,
  pageSize: 3,
  getId: (s: Station) => s.id,
  rowLabel: (s: Station) => "Select " + s.name,
};
type SharedTable = Pick<DataTableProps<Station>, "renderBulk" | "onSelectionChange" | "onQueryChange" | "ref"> & {
  query: TableQuery;
  selection: readonly string[];
  rows: Station[];
};

/** Ask your server for one page here. */
async function fetchPage(rows: Station[], query: TableQuery, signal: AbortSignal) {
  // A broad search takes longer, so answers can arrive out of order.
  await new Promise((resolve) => setTimeout(resolve, query.search.length === 1 ? 650 : 120));
  signal.throwIfAborted();
  return queryRows(rows, columns, query, shared.pageSize);
}

function Remote({ rows, query, offline, ...props }: SharedTable & { offline: boolean }) {
  const disconnected = useRef(offline);
  const remote = useLatestQuery(JSON.stringify([query, rows]), async (signal) => {
    const page = await fetchPage(rows, query, signal);
    if (disconnected.current) {
      disconnected.current = false;
      throw Error("Disconnected");
    }
    return page;
  });
  // Rows, pager and focus stay in place while the next page is in flight.
  const result = remote.status === "ready" ? remote.data : remote.previous;
  return (
    <DataTable
      {...shared}
      {...props}
      query={query}
      pending={remote.status === "pending"}
      error={
        remote.status === "failed" && (
          <>
            Connection lost.{" "}
            <Button size="xs" variant="default" onClick={remote.retry}>
              Retry
            </Button>
          </>
        )
      }
      matchIds={result?.matches.map(shared.getId) ?? []}
      result={result ?? { rows: [] }}
    />
  );
}

/** Rows come from this page or from a server. An offline source fails once, so that Retry can recover. */
export function Example({ source = "local" }: { source?: "local" | "remote" | "offline" }) {
  const root = useRef<HTMLDivElement>(null);
  const notices = useRef<NotificationHandle>(null);
  const [archived, archive] = useState<readonly string[]>([]);
  const rows = useMemo(() => stations.filter(({ id }) => !archived.includes(id)), [archived]);
  const [query, update] = useState(initialQuery);
  const [selection, select] = useState<readonly string[]>([]);
  function store(ids: readonly string[]) {
    const [first, ...others] = stations.filter(({ id }) => ids.includes(id));
    archive((earlier) => [...earlier, ...ids]);
    update({ ...query, page: 1 });
    notices.current?.push({
      id: ids.join(),
      tone: "success",
      // One station goes by its name, so that each notice shows what its Undo brings back.
      message: (others.length ? ids.length + " stations" : first?.name) + " archived",
      action: {
        label: "Undo",
        run: () => {
          archive((now) => now.filter((id) => !ids.includes(id)));
          root.current?.querySelector<HTMLInputElement>("input[type=search]")?.focus();
        },
      },
    });
  }
  const table: SharedTable = {
    ref: root,
    query,
    onQueryChange: update,
    selection,
    onSelectionChange: select,
    rows,
    renderBulk: (ids, clear) => (
      <Button
        size="xs"
        onClick={() => {
          store(ids);
          clear();
        }}
      >
        Archive selected
      </Button>
    ),
  };
  return (
    <Stack gap="sm">
      {/* Archiving moves focus to the search field, so its notice belongs beside that. */}
      <NotificationQueue label="Station updates" labels={{ empty: "Nothing left to undo." }} handleRef={notices} />
      {source === "local" ? <DataTable {...shared} {...table} /> : <Remote {...table} offline={source === "offline"} />}
    </Stack>
  );
}
