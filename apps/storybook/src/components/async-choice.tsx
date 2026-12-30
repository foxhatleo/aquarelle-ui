import { AsyncChoice } from "@aquarelle-ui/react/forms";
import { useRef } from "react";
export const defaults = { label: "Destination", labels: { search: "Find a station" } };

export function Example(props: Omit<Parameters<typeof AsyncChoice>[0], "load" | "value" | "query"> = defaults) {
  const failed = useRef(false);
  return (
    <AsyncChoice
      {...props}
      load={async (term, signal) => {
        signal.throwIfAborted();
        if (term === "North Jetty" && !failed.current) {
          failed.current = true;
          throw Error("Offline");
        }
        failed.current = false;
        return ["North Jetty", "East Pier"]
          .filter((s) => s.toLowerCase().includes(term.toLowerCase()))
          .map((label) => ({ label, value: label === "East Pier" ? "EP-02" : label }));
      }}
    />
  );
}
