"use client";
import { DataTable, type TableResult, initialQuery, useLatestQuery } from "@aquarelle-ui/react/data";
import { useState } from "react";

import { columns, findRecords } from "./records";

export function RecordsTable({ first }: { first: TableResult<string> }) {
  const [query, setQuery] = useState(initialQuery);
  const load = async () => {
    performance.mark("records-request");
    return findRecords(query);
  };
  const remote = useLatestQuery<TableResult<string>>(JSON.stringify(query), load, {
    initial: { key: JSON.stringify(initialQuery), data: first },
  });
  return (
    <DataTable
      caption="Observations"
      columns={columns}
      getId={(name) => name}
      pageSize={1}
      query={query}
      onQueryChange={setQuery}
      pending={remote.status === "pending"}
      result={(remote.status === "ready" ? remote.data : remote.previous) ?? { rows: [] }}
    />
  );
}
