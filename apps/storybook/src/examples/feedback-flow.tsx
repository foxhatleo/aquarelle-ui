import { Button, Group, List, Stack, Text } from "@aquarelle-ui/react";
import { ConfirmDialog, NotificationQueue, type NotificationHandle } from "@aquarelle-ui/react/feedback";
import { Disclosure } from "@aquarelle-ui/react/motion";
import { useEffect, useRef, useState } from "react";

// Long enough to read a sentence.
const timeout = 6000;
async function deleteNote(_signal: AbortSignal) {
  // Ask your server to delete the note here. Pass the signal to the request.
  await new Promise((resolve) => setTimeout(resolve, 600));
}

function FieldNote({ archived }: { archived: boolean }) {
  return (
    <>
      <Stack gap="2xs">
        <Text fw={600}>Low water at North Jetty</Text>
        <Text c="text-muted">{archived ? "Archive" : "Reading list"}</Text>
        <Text>The bottom step was clear at dawn on 16 March.</Text>
      </Stack>
      <Disclosure label="Three sources">
        <List type="ordered">
          <List.Item>Field notebook entry for 16 March</List.Item>
          <List.Item>Harbour gauge readings</List.Item>
          <List.Item>Lower path survey</List.Item>
        </List>
      </Disclosure>
    </>
  );
}

export function Example({ onDelete = deleteNote }: { onDelete?: (signal: AbortSignal) => Promise<void> }) {
  const notices = useRef<NotificationHandle>(null);
  const result = useRef<HTMLParagraphElement>(null);
  const [place, move] = useState<"list" | "archive" | "deleted">("list");
  const [deleting, wait] = useState(false);
  const deleted = place === "deleted";
  useEffect(() => {
    if (!deleted) return;
    const { activeElement: active, body } = document;
    // The buttons are gone, so their place says what happened.
    if (active === body || active?.closest("[role=dialog]")) result.current?.focus();
    // After a slow deletion the reader can be elsewhere. Leave them there.
    else notices.current?.push({ id: "note", message: "Field note deleted", tone: "success", timeout });
  }, [deleted]);

  function restore() {
    move("list");
    notices.current?.push({ id: "note", message: "Field note restored", tone: "success", timeout });
  }
  function archive() {
    move("archive");
    notices.current?.push({
      id: "note",
      tone: "success",
      message: "Field note archived",
      action: { label: "Undo", run: restore },
    });
  }
  async function remove(signal: AbortSignal) {
    // Undo and Restore could otherwise bring back a note that is on its way out.
    notices.current?.dismiss("note");
    wait(true);
    try {
      await onDelete(signal);
      move("deleted");
    } finally {
      wait(false);
    }
  }
  function saveCopies() {
    for (const name of ["Readings", "Notes"])
      notices.current?.push({ id: name, message: name + " saved", tone: "success", timeout });
  }
  return (
    <Stack gap="sm">
      {!deleted && <FieldNote archived={place === "archive"} />}
      <Group>
        {deleted ? (
          <Text ref={result} tabIndex={-1}>
            Note deleted.
          </Text>
        ) : (
          <Button variant="default" disabled={deleting} onClick={place === "archive" ? restore : archive}>
            {place === "archive" ? "Restore note" : "Archive note"}
          </Button>
        )}
        {!deleted && (
          <Button variant="subtle" onClick={saveCopies}>
            Save local copies
          </Button>
        )}
        <ConfirmDialog
          title="Delete this note permanently?"
          confirmLabel="Delete"
          tone="danger"
          onConfirm={remove}
          renderTrigger={(props) =>
            place === "archive" && (
              <Button {...props} variant="light" color="danger">
                Delete permanently
              </Button>
            )
          }
        >
          The note and its three sources will be gone for everyone. You cannot undo this.
        </ConfirmDialog>
      </Group>
      <NotificationQueue label="Field note updates" handleRef={notices} />
    </Stack>
  );
}
