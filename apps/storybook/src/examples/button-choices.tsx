import { Button, Group, StatusIndicator } from "@aquarelle-ui/react";
import { useState } from "react";

export function ButtonChoices() {
  const [result, report] = useState("");
  return (
    <Group gap="sm">
      <Button variant="default" onClick={() => report("Changes discarded.")}>
        Cancel
      </Button>
      <Button onClick={() => report("Changes saved.")}>Save changes</Button>
      <output>
        {result && (
          <StatusIndicator tone={result === "Changes saved." ? "success" : "neutral"}>{result}</StatusIndicator>
        )}
      </output>
    </Group>
  );
}
