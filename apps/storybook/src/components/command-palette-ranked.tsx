import { Stack, Text } from "@aquarelle-ui/react";
import { useLatestQuery } from "@aquarelle-ui/react/data";
import { CommandPalette } from "@aquarelle-ui/react/workspace";
import { useState } from "react";

const notes = [
  { id: "1", text: "High tide reached the estuary." },
  { id: "4", text: "Estuary salinity fell after the rain." },
  { id: "8", text: "The lake froze overnight." },
];

export function Example() {
  const [query, setQuery] = useState("");
  const [note, open] = useState("");
  const result = useLatestQuery(query, async (signal) => {
    // Simulate searching the full notes on a server. Earlier matches rank higher.
    await new Promise((resolve) => setTimeout(resolve, 450));
    signal.throwIfAborted();
    const term = query.trim().toLowerCase();
    if (term === "offline") throw new Error("Offline");
    return notes
      .map(({ id, text }) => ({ id, text, position: text.toLowerCase().indexOf(term) }))
      .filter(({ position }) => position >= 0)
      .toSorted((a, b) => a.position - b.position);
  });
  const matches = result.status === "ready" ? result.data : [];
  return (
    <Stack align="start">
      <Text>Search the notes for “estuary” or try “offline” to see how to recover from a failed search.</Text>
      <CommandPalette
        title="Search field notes"
        query={query}
        onQueryChange={setQuery}
        filter={false}
        pending={result.status === "pending"}
        commands={matches.map(({ id, text }) => ({ id, label: "Open Station " + id, run: () => open(text) }))}
        labels={result.status === "failed" ? { noMatches: "Search failed. Change your query to retry." } : {}}
      />
      <output>{note}</output>
    </Stack>
  );
}
