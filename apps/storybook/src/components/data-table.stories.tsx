import { Button, EmptyState, Group } from "@aquarelle-ui/react";
import { DataTable, type DataTableProps, initialQuery, queryRows, useLatestQuery } from "@aquarelle-ui/react/data";
import { AppShell } from "@aquarelle-ui/react/workspace";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { choice } from "../catalog/controls";
import { sortTable } from "../catalog/interactions";
import { story, type Preset } from "../catalog/playground";
import { Example, defaults, depth, station } from "./data-table";

export default {
  title: "Components/Data display/DataTable",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "DataTable",
      Example: () => <Example {...defaults} />,

      description:
        "Find, sort and select rows in a collection. Supply rows for local filtering or a result for an externally managed query.",
      workflow: { label: "Station records from a server", id: "workflows-station-records--remote-query" },
      guidance:
        "Pass exactly one of `rows` or `result`. Use stable record IDs and a caption. Align figures to the end and mark the column that names each row. Column values drive sorting and search. Set `searchValue` when a cell shows different text. Selection spans filters and pages. Review the off-page count before applying a bulk action. For a remote result, answer `onQueryChange`, keep passing the previous rows while loading and ignore stale requests. `useLatestQuery` does the last two. When a remote page loses its last row, request the page before it. Keep the actions of `renderBulk` short, because their bar covers rows.",
      accessibility:
        "After a bulk action, focus moves to the search field, so put a notice with Undo above the table. Wrap the numbers and codes that `render` returns in `bdi`, which keeps their order in a right-to-left page.",
      alternatives: { Table: "readers only read the values", List: "each item is one line of text" },
      related: ["CollectionToolbar", "Table", "ScrollRegion"],
    },
  },
} satisfies Meta;
// The example builds the functions of its columns. A table takes rows or a result, so edit the one it has. Its query
// needs every field, and an empty locale is not a language.
const preset: Preset = {
  controls: {
    query: { control: false },
    locale: choice(["en", "de", "ar", "ja"]),
    columns: choice(["Station and depth", "Depth first", "Station only"]),
    rows: { control: "object", if: { arg: "result", exists: false } },
    result: { control: "object", if: { arg: "rows", exists: false } },
  },
  adapt: ({ rows, ...props }) => (props.result === undefined ? { ...props, rows } : props),
};
export const Playground = {
  ...story(
    "DataTable",
    Example,
    { ...defaults, query: initialQuery, selection: [] },
    ["onQueryChange", "onSelectionChange"],
    preset,
  ),
} satisfies StoryObj;
// Test the local API directly. The manager test exercises controlled updates,
// which start a new args render and clear the previous render's mock history.
export const Interaction = {
  ...Playground,
  tags: ["!dev"],
  args: { ...Playground.args, query: undefined, selection: undefined },
  play: sortTable,
};
export const Empty = { ...Playground, args: { ...Playground.args, rows: [] } };
export const EmptyWithAction = {
  render: () => (
    <Example
      {...defaults}
      rows={[]}
      emptyState={
        <EmptyState title="No stations yet" order={2} action={<Button size="xs">Add a station</Button>}>
          Add the first station to begin the survey.
        </EmptyState>
      }
    />
  ),
} satisfies StoryObj;
export const Loading = { ...Playground, args: { ...Playground.args, rows: [], pending: true } };
export const Refreshing = { ...Playground, args: { ...Playground.args, pending: true } };
function RecoverableTable({ error, ...props }: NonNullable<Parameters<typeof Example>[0]>) {
  const [recovered, retry] = useState(false);
  return (
    <Example
      {...props}
      error={
        !recovered && error ? (
          <Group>
            {error}
            <Button size="xs" variant="default" onClick={() => retry(true)}>
              Retry
            </Button>
          </Group>
        ) : null
      }
    />
  );
}
export const Failed = {
  ...story(
    "DataTable",
    RecoverableTable,
    { ...Playground.args, error: "Unable to load the survey." },
    ["onQueryChange", "onSelectionChange"],
    preset,
  ),
};
type RemoteProps = Pick<DataTableProps<(typeof defaults.rows)[number]>, "onQueryChange" | "onSelectionChange"> & {
  caption: string;
  pageSize: number;
  selection: readonly string[];
};
/** The table asks for rows. The application filters, sorts and pages them, like a server would. */
function RemoteTable({ pageSize, onQueryChange, ...props }: RemoteProps) {
  const [query, setQuery] = useState(initialQuery);
  const remote = useLatestQuery(JSON.stringify([query, pageSize]), async (signal) => {
    await new Promise((resolve) => setTimeout(resolve, 120));
    signal.throwIfAborted();
    return queryRows(defaults.rows, [station, depth], query, pageSize);
  });
  const result = remote.status === "ready" ? remote.data : remote.previous;
  return (
    <Example
      {...props}
      pageSize={pageSize}
      query={query}
      onQueryChange={(next) => {
        onQueryChange?.(next);
        setQuery(next);
      }}
      pending={remote.status === "pending"}
      result={result ?? { rows: [] }}
      matchIds={result?.matches.map((row) => row.id) ?? []}
    />
  );
}
export const ExternalResult = {
  ...story(
    "DataTable",
    RemoteTable,
    { caption: defaults.caption, pageSize: defaults.pageSize, selection: [] },
    ["onQueryChange", "onSelectionChange"],
    // The story answers with its own rows, result and loading state, and always searches the same columns.
    {
      controls: {
        ...preset.controls,
        rows: { control: false },
        result: { control: false },
        pending: { control: false },
        columns: { control: false },
      },
    },
  ),
};

export const LocalDefaults = {
  ...Playground,
  args: { ...Playground.args, query: undefined, selection: undefined, defaultSelection: ["east"] },
};

const many = Array.from({ length: 40 }, (_, index) => ({
  id: "visit-" + index,
  name: "Visit " + (index + 1),
  depth: 8 + ((index * 7) % 30),
}));
export const ManyRecords = {
  render: () => (
    <Example
      {...defaults}
      caption="Spring visits"
      rows={many}
      pageSize={many.length}
      renderBulk={(_ids, clear) => (
        <Button size="xs" onClick={clear}>
          Archive selected
        </Button>
      )}
    />
  ),
} satisfies StoryObj;

const visits = [
  { id: "NJ-1040", name: "North Jetty", local: "北桟橋観測所", water: "Harbour", visit: "2027-03-16", depth: 16 },
  { id: "SM-0212", name: "Salt Marsh", local: "塩沼観測所", water: "Estuary", visit: "2027-03-16", depth: 9 },
];
type Visit = (typeof visits)[number];
export const WithinAppShell = {
  render: () => (
    <AppShell sidebar="Records" labels={{ navigation: "Sections" }}>
      <DataTable<Visit>
        caption="Station visits"
        rows={visits}
        getId={(row) => row.id}
        rowLabel={(row) => "Select " + row.name}
        columns={[
          { id: "id", label: "Record", value: (row) => row.id, nowrap: true },
          { id: "name", label: "Station", value: (row) => row.name, rowHeader: true },
          {
            id: "local",
            label: "Local name",
            value: (row) => row.local,
            render: (row) => <span lang="ja">{row.local}</span>,
          },
          { id: "water", label: "Water", value: (row) => row.water },
          { id: "visit", label: "Last visit", value: (row) => row.visit, nowrap: true },
          { id: "depth", label: "Depth (cm)", value: (row) => row.depth, sortable: true, align: "end" },
        ]}
      />
    </AppShell>
  ),
} satisfies StoryObj;
