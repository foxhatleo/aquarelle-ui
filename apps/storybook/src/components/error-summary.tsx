import { Stack, TextInput } from "@aquarelle-ui/react";
import { ErrorSummary } from "@aquarelle-ui/react/forms";

export const defaults = { errors: [{ id: "station-name", message: "Enter the station name." }] };
export function Example(props: Partial<Parameters<typeof ErrorSummary>[0]> = {}) {
  return (
    <Stack>
      <ErrorSummary {...defaults} {...props} />
      <TextInput id="station-name" label="Station name" error="Enter the station name." />
    </Stack>
  );
}
