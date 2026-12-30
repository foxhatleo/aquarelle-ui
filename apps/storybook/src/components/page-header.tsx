import { Button, Stack } from "@aquarelle-ui/react";
import { PageHeader } from "@aquarelle-ui/react/workspace";
import { useState } from "react";

export const defaults = { title: "Observation log", description: "North Jetty in June", order: 2 } as const;
export function Example(props: Partial<Parameters<typeof PageHeader>[0]> = {}) {
  const [count, add] = useState(0);
  return (
    <Stack gap="xs">
      <PageHeader {...defaults} actions={<Button onClick={() => add((n) => n + 1)}>Add record</Button>} {...props} />
      <output className="aq-tabular">
        {count > 0 && (
          <bdi>
            {count} {count === 1 ? "record" : "records"} added
          </bdi>
        )}
      </output>
    </Stack>
  );
}
