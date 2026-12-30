import { Stack, TextInput } from "@aquarelle-ui/react";
import { SaveBar } from "@aquarelle-ui/react/forms";
import { useState } from "react";
export const defaults = { pending: false, labels: { save: "Save changes", reset: "Reset" } };
export function Example(props: Parameters<typeof SaveBar>[0] = defaults) {
  const [message, set] = useState("");
  const [saved, remember] = useState("East Pier");
  const [station, edit] = useState("North Jetty");
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        remember(station);
        set("Changes saved");
      }}
      onReset={() => {
        edit(saved);
        set("Changes reset");
      }}
    >
      <Stack>
        <TextInput
          label="Station"
          value={station}
          onChange={(event) => {
            edit(event.currentTarget.value);
            set("");
          }}
        />
        <SaveBar
          status={message || (station === saved ? "No changes" : "Unsaved changes")}
          {...props}
          disabled={props.disabled ?? station === saved}
        />
      </Stack>
    </form>
  );
}
