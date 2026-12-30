import type { Choice } from "@aquarelle-ui/react/forms";

// The server finds the first choices, and the browser searches the rest.
export function findStations(term: string): Choice[] {
  return ["Harbour light", "Salt marsh"]
    .filter((name) => name.toLowerCase().includes(term.toLowerCase()))
    .map((name) => ({ value: name, label: name }));
}
