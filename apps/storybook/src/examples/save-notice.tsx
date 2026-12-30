import { Button, Group, Stack } from "@aquarelle-ui/react";
import { NotificationQueue, type NotificationHandle } from "@aquarelle-ui/react/feedback";
import { useRef } from "react";

export function SaveNotice() {
  const notices = useRef<NotificationHandle>(null);
  function report(message: string) {
    notices.current?.push({ id: "note", message, tone: "success", timeout: 6000 });
  }
  function archive() {
    // A notice with an action has no timeout. It stays until someone uses or dismisses it.
    notices.current?.push({
      id: "note",
      message: "Note archived",
      tone: "neutral",
      action: { label: "Undo", run: () => report("Note restored") },
    });
  }
  return (
    <Stack gap="xs">
      <Group>
        <Button variant="default" onClick={archive}>
          Archive note
        </Button>
        <Button onClick={() => report("Note saved")}>Save note</Button>
      </Group>
      <NotificationQueue label="Survey updates" handleRef={notices} />
    </Stack>
  );
}
