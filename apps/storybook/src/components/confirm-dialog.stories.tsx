import { Button, Drawer, Group, Stack, TextInput } from "@aquarelle-ui/react";
import { ConfirmDialog } from "@aquarelle-ui/react/feedback";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRef, useState } from "react";

import { failedConfirmation, confirmDeletion, pendingDeletion, cancelDeletion } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./confirm-dialog";

export default {
  title: "Components/Overlays/ConfirmDialog",
  id: "components-feedback-confirmdialog",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "ConfirmDialog",
      Example,

      description: "Ask for confirmation before an action with consequences.",
      guidance:
        "Say what is lost and whether it can come back. Keep the dialog mounted until the request settles, and say what went wrong with an `errorMessage` function. Set a network deadline and check uncertain outcomes before retrying.",
      accessibility:
        "Cancel receives focus first. After five seconds, Hide dialog, Escape and the close button let the reader leave without canceling or repeating the request.",
      alternatives: {
        Modal: "the task has fields or several steps",
        NotificationQueue: "the action can be undone, so nobody has to confirm it",
      },
      related: ["Modal", "Alert", "NotificationQueue"],
    },
  },
} satisfies Meta;
export const Playground = {
  ...story("ConfirmDialog", Example, defaults, ["onOpenedChange", "onClose", "onConfirm", "onError"]),
} satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: confirmDeletion };
export const Neutral = {
  ...Playground,
  args: {
    ...Playground.args,
    tone: "neutral",
    confirmLabel: "Submit",
    title: "Submit observation?",
    children: "You cannot edit it afterwards.",
  },
};
export const Failure = { ...Playground, play: failedConfirmation };
export const Pending = { ...Playground, play: pendingDeletion };
export const Cancellation = { ...Playground, play: cancelDeletion };

function SlowDeletion() {
  const delayClose = useRef(false);
  const [opened, setOpened] = useState(false);
  const [request, start] = useState<PromiseWithResolvers<void>>();
  const [result, report] = useState("");
  function settle(ok: boolean) {
    delayClose.current = ok;
    if (ok) request?.resolve();
    else request?.reject(new Error("Offline"));
    report(ok ? "Deleted." : "No changes saved.");
    start(undefined);
  }
  return (
    <Group>
      <ConfirmDialog
        opened={opened}
        onOpenedChange={(next) => {
          // Simulate a host that acknowledges the successful write separately from its response.
          if (!next && delayClose.current) delayClose.current = false;
          else setOpened(next);
        }}
        title="Delete observation?"
        confirmLabel="Delete"
        tone="danger"
        labels={{ pending: "Deleting observation…" }}
        errorMessage={(error) =>
          error instanceof Error && error.message === "Offline"
            ? "No connection. The observation is still in your list."
            : "This didn't finish. Try again or cancel."
        }
        renderTrigger={(props) => (
          <Button {...props} variant="light" color="danger">
            Delete observation
          </Button>
        )}
        onConfirm={(signal) => {
          const operation = Promise.withResolvers<void>();
          signal.addEventListener("abort", () => operation.reject(signal.reason), { once: true });
          report("");
          start(operation);
          return operation.promise;
        }}
      >
        After five seconds you can hide this dialog and choose the simulated outcome.
      </ConfirmDialog>
      {request && (
        <>
          <Button variant="default" onClick={() => settle(true)}>
            Simulate success
          </Button>
          <Button variant="default" onClick={() => settle(false)}>
            Simulate failure
          </Button>
        </>
      )}
      {result === "Deleted." && opened && <Button onClick={() => setOpened(false)}>Acknowledge update</Button>}
      <output>{result}</output>
    </Group>
  );
}
export const Slow: StoryObj = { render: () => <SlowDeletion /> };

function StationForm() {
  const [removed, remove] = useState(false);
  return (
    <Drawer title="Edit station" renderTrigger={(trigger) => <Button {...trigger}>Edit station</Button>}>
      <Stack align="start">
        <TextInput label="Station name" defaultValue="Harbour" />
        <ConfirmDialog
          title="Remove station?"
          confirmLabel="Remove"
          tone="danger"
          renderTrigger={(trigger) => (
            <Button variant="default" {...trigger}>
              Remove station
            </Button>
          )}
          onConfirm={() => remove(true)}
        >
          Its readings stay in the archive. Escape returns to the form.
        </ConfirmDialog>
        <output>{removed && "Station removed."}</output>
      </Stack>
    </Drawer>
  );
}
export const LongText = {
  ...Playground,
  args: {
    ...Playground.args,
    tone: "neutral",
    title: "Merge two stations?",
    confirmLabel: "Merge",
    children: Array.from(
      { length: 16 },
      (_, i) => `Reading ${i + 1} of the old station moves to North Jetty and keeps its time, depth and photographs. `,
    ).join(""),
  },
};
export const InsideDrawer: StoryObj = { render: () => <StationForm /> };
