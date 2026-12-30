import { Stack, Text } from "@aquarelle-ui/react";
import { Composer, type ComposerProps } from "@aquarelle-ui/react/chat";
import { useState } from "react";

import { useAttachments } from "../catalog/attachments";

export const defaults = {
  status: "idle",
  suggestions: ["Compare stations"],
  onSend: () => true,
  onStop: () => {},
  onRetry: () => {},
} as const;
function Preview(props: ComposerProps) {
  const [status, change] = useState(props.status);
  return (
    <Stack gap="sm">
      <Composer
        {...props}
        {...useAttachments(props)}
        status={status}
        onSend={async (...args) => {
          const accepted = await props.onSend(...args);
          change(accepted ? "complete" : "failed");
          return accepted;
        }}
        onStop={() => {
          props.onStop();
          change("stopped");
        }}
        onRetry={() => {
          props.onRetry();
          change("complete");
        }}
      />
      {status === "complete" && <Text>Message sent.</Text>}
    </Stack>
  );
}

export function Example(props: ComposerProps = defaults) {
  return <Preview key={props.status} {...props} />;
}
