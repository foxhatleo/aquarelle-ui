import type { TableQuery } from "@aquarelle-ui/react/data";
import { queryRows } from "@aquarelle-ui/react/ssr";

// Both sides of the client boundary load this module, because column functions cannot cross it.
export const columns = [{ id: "name", label: "Observation", value: (name: string) => name, sortable: true }];
export function findRecords(query: TableQuery) {
  const { rows, total } = queryRows(["Harbour lights", "Harbour swell"], columns, query, 1);
  return { rows, total };
}
