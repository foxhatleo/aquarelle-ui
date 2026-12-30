import { CommandPalette } from "@aquarelle-ui/react/workspace";
import { useState } from "react";
export const defaults = {
  title: "Station commands",
  commands: [
    { id: "review", label: "Review report" },
    { id: "share", label: "Share notes" },
  ],
};
export function Example({
  commands,
  ...props
}: Omit<Parameters<typeof CommandPalette>[0], "commands" | "opened" | "query"> & typeof defaults = defaults) {
  const [result, show] = useState("");
  return (
    <>
      <CommandPalette
        {...props}
        commands={commands.map((command) => ({ ...command, run: () => show(command.label) }))}
      />
      <output style={{ display: "block", marginBlockStart: result ? "var(--aq-space-md)" : 0 }}>{result}</output>
    </>
  );
}
