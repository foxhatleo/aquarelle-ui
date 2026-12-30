import { Button, Group, Modal, Stack, TextInput } from "@aquarelle-ui/react";
import { NotificationQueue, type NotificationHandle } from "@aquarelle-ui/react/feedback";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRef, useState } from "react";

import { clearNotice } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { SaveNotice } from "../examples/save-notice";
import { exampleSource } from "../source";
import { Example, defaults } from "./notification-queue";
export default {
  title: "Components/Feedback/NotificationQueue",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "NotificationQueue",
      Example: SaveNotice,
      demoSource: exampleSource("save-notice"),
      description: "Queue brief announcements without interrupting the current task.",
      guidance:
        "Mount one queue with a floating `placement` near the root of your app, and push notices through `handleRef`. A notice leaves by itself only when it has a `timeout`. One with the danger tone or an `action` stays until someone answers or dismisses it. Pushing the same ID again replaces the earlier notice. F8 moves focus to a floating queue and back, even from a dialog. Keep an inline queue beside the control it answers.",
      alternatives: {
        Alert: "the problem has a place on the page and stays until it is fixed",
        StatusIndicator: "a record needs its state in a word or two",
        ConfirmDialog: "people have to decide before anything happens",
      },
      workflow: { label: "Motion and feedback", id: "workflows-motion-and-feedback--overview" },
      related: ["Alert", "ConfirmDialog"],
    },
  },
} satisfies Meta;
function WithTrigger(props: Parameters<typeof Example>[0]) {
  const notices = useRef<NotificationHandle>(null);
  return (
    <Stack gap="xs">
      <Group>
        <Button
          onClick={() => notices.current?.push({ id: "note", message: "Note saved", tone: "success", timeout: 6000 })}
        >
          Save note
        </Button>
      </Group>
      <Example {...props} handleRef={notices} />
    </Stack>
  );
}
export const Playground = {
  ...story("NotificationQueue", WithTrigger, defaults, ["onDismiss"]),
} satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: clearNotice };
export const Actionable: StoryObj = {
  render: function Records() {
    const [restored, restore] = useState<string[]>([]);
    return (
      <>
        <NotificationQueue
          defaultItems={["Harbour", "Lighthouse", "River mouth"].map((name) => ({
            id: name,
            message: name + " archived",
            tone: "neutral",
            action: { label: "Undo", run: () => restore((names) => [...names, name]) },
          }))}
        />
        <output>{restored.length > 0 && "Restored " + restored.join(", ")}</output>
      </>
    );
  },
};

function Stations() {
  const notices = useRef<NotificationHandle>(null);
  const [name, rename] = useState("Harbour");
  function save() {
    notices.current?.push({ id: "name", message: name + " saved", tone: "success", timeout: 6000 });
  }
  function sync() {
    notices.current?.push({
      id: "sync",
      message: "Tide gauge offline. New readings wait on this device.",
      tone: "danger",
      action: {
        label: "Retry",
        run: () =>
          notices.current?.push({ id: "sync", message: "Tide gauge connected", tone: "success", timeout: 6000 }),
      },
    });
  }
  return (
    <Group>
      <Button onClick={save}>Save station</Button>
      <Modal
        title="Edit station"
        renderTrigger={(trigger) => (
          <Button variant="default" {...trigger}>
            Edit station
          </Button>
        )}
      >
        <Stack>
          <TextInput label="Name" value={name} onChange={(event) => rename(event.currentTarget.value)} />
          <Group>
            <Button variant="default" onClick={sync}>
              Sync readings
            </Button>
            <Button onClick={save}>Save</Button>
          </Group>
        </Stack>
      </Modal>
      <NotificationQueue placement="bottom-end" handleRef={notices} />
    </Group>
  );
}
/** Notices from inside a dialog stay in reach. Press F8 to go to them and again to return. */
export const Floating: StoryObj = { render: () => <Stations /> };
/** With doubled text or in a narrow column, the action moves below the message. */
export const LongWords: StoryObj = {
  render: () => (
    <Stack maw="16rem">
      <NotificationQueue
        defaultItems={[
          {
            id: "tide",
            message: <span lang="ja">潮位記録の送信に失敗しました。通信が回復してからもう一度お試しください。</span>,
            tone: "danger",
            action: { label: "Try the upload again", run: () => {} },
          },
          {
            id: "access",
            message: <span lang="de">Der Zugriff auf die Messstation wurde geteilt.</span>,
            tone: "info",
            action: { label: "Berechtigungen widerrufen", run: () => {} },
          },
        ]}
      />
    </Stack>
  ),
};
