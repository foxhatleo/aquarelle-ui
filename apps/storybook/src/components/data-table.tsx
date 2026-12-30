import { type Column, DataTable, type DataTableProps } from "@aquarelle-ui/react/data";
export const defaults = {
  caption: "Channel survey",
  pageSize: 3,
  pending: false,
  rows: [
    { id: "north", name: "North Jetty", depth: 16 },
    { id: "east", name: "East Pier", depth: 9 },
    { id: "south", name: "South Pier", depth: 28 },
    { id: "west", name: "West Bank", depth: 12 },
  ],
};
type Row = (typeof defaults.rows)[number];
// Columns that stay the same objects are not searched and sorted again on every render.
export const station: Column<Row> = { id: "name", label: "Station", value: (r) => r.name, sortable: true };
export const depth: Column<Row> = {
  id: "depth",
  label: "Depth",
  value: (r) => r.depth,
  sortable: true,
  align: "end",
  width: "8rem",
};
const layouts = {
  "Station and depth": [station, depth],
  "Depth first": [depth, station],
  "Station only": [station],
};
type TableOptions<T> = T extends unknown ? Omit<T, "columns" | "getId"> & { columns?: keyof typeof layouts } : never;
export function Example({ columns = "Station and depth", ...props }: TableOptions<DataTableProps<Row>> = defaults) {
  return (
    <DataTable<Row> columns={layouts[columns]} getId={(r) => r.id} rowLabel={(r) => "Select " + r.name} {...props} />
  );
}
