import { Button, Group, Modal, Stack, Text } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRef, useState } from "react";

import { dialog } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./modal";
export default {
  title: "Components/Overlays/Modal",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Modal",
      Example,
      description: "Present a focused task that interrupts the current flow.",
      guidance:
        "Give the dialog a title. End a task with an element of the class `aq-dialog-footer`, which keeps its actions in view, as in the Footer story. The provider names the close button, so translate it there with `labels.close`.",
      accessibility: "Tab stays inside the dialog. Escape closes it and returns focus to the trigger.",
      alternatives: {
        ConfirmDialog: "people only answer one question",
        Drawer: "people need the page beside the panel",
        Popover: "a few details fit beside their button",
      },
      pair: {
        do: 'Open it for one task that someone asked for, such as "Review import".',
        avoid: "Opening it by itself while someone is reading.",
      },
      related: ["ConfirmDialog", "Drawer", "Popover"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Modal", Example, defaults, ["onOpenedChange", "onClose"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: dialog };

function ImportReview() {
  const [opened, setOpened] = useState(false);
  const [imported, finish] = useState(false);
  return (
    <Group>
      <Modal
        title="Review import"
        opened={opened}
        onOpenedChange={setOpened}
        renderTrigger={(trigger) => <Button {...trigger}>Review import</Button>}
      >
        <Stack gap="xs">
          {Array.from({ length: 18 }, (_, i) => (
            <Text key={i}>Reading {i + 1} at North Jetty</Text>
          ))}
        </Stack>
        <div className="aq-dialog-footer">
          <Button variant="default" onClick={() => setOpened(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              finish(true);
              setOpened(false);
            }}
          >
            Import
          </Button>
        </div>
      </Modal>
      <output>{imported && "18 readings imported."}</output>
    </Group>
  );
}
/** The actions stay in view while the readings scroll behind them. */
export const Footer: StoryObj = { render: () => <ImportReview /> };

export const ModalBody = {
  ...story(
    "ModalBody",
    (props: Record<string, unknown>) => (
      <Modal.Root renderTrigger={(trigger) => <Button {...trigger}>Review import</Button>}>
        <Modal.Overlay />
        <Modal.Content>
          <Modal.Header>
            <Modal.Title>Review import</Modal.Title>
            <Modal.CloseButton />
          </Modal.Header>
          <Modal.Body {...props} />
        </Modal.Content>
      </Modal.Root>
    ),
    { children: "18 records are ready for review." },
    [],
  ),
  name: "ModalBody",
  tags: ["!dev"],
};
export const ModalCloseButton = {
  ...story(
    "ModalCloseButton",
    (props: Record<string, unknown>) => (
      <Modal.Root renderTrigger={(trigger) => <Button {...trigger}>Review import</Button>}>
        <Modal.Overlay />
        <Modal.Content>
          <Modal.Header>
            <Modal.Title>Review import</Modal.Title>
            <Modal.CloseButton {...props} />
          </Modal.Header>
          <Modal.Body>18 records are ready for review.</Modal.Body>
        </Modal.Content>
      </Modal.Root>
    ),
    {},
    ["onClick"],
  ),
  name: "ModalCloseButton",
  tags: ["!dev"],
};
export const ModalContent = {
  ...story(
    "ModalContent",
    (props: Record<string, unknown>) => (
      <Modal.Root renderTrigger={(trigger) => <Button {...trigger}>Review import</Button>}>
        <Modal.Overlay />
        <Modal.Content {...props}>
          <Modal.Header>
            <Modal.Title>Review import</Modal.Title>
            <Modal.CloseButton />
          </Modal.Header>
          <Modal.Body>18 records are ready for review.</Modal.Body>
        </Modal.Content>
      </Modal.Root>
    ),
    {},
    [],
  ),
  name: "ModalContent",
  tags: ["!dev"],
};
export const ModalHeader = {
  ...story(
    "ModalHeader",
    (props: Record<string, unknown>) => (
      <Modal.Root renderTrigger={(trigger) => <Button {...trigger}>Review import</Button>}>
        <Modal.Overlay />
        <Modal.Content>
          <Modal.Header {...props}>
            <Modal.Title>Review import</Modal.Title>
            <Modal.CloseButton />
          </Modal.Header>
          <Modal.Body>18 records are ready for review.</Modal.Body>
        </Modal.Content>
      </Modal.Root>
    ),
    {},
    [],
  ),
  name: "ModalHeader",
  tags: ["!dev"],
};
export const ModalOverlay = {
  ...story(
    "ModalOverlay",
    (props: Record<string, unknown>) => (
      <Modal.Root renderTrigger={(trigger) => <Button {...trigger}>Review import</Button>}>
        <Modal.Overlay {...props} />
        <Modal.Content>
          <Modal.Header>
            <Modal.Title>Review import</Modal.Title>
            <Modal.CloseButton />
          </Modal.Header>
          <Modal.Body>18 records are ready for review.</Modal.Body>
        </Modal.Content>
      </Modal.Root>
    ),
    {},
    [],
  ),
  name: "ModalOverlay",
  tags: ["!dev"],
};
export const ModalRoot = {
  ...story(
    "ModalRoot",
    (props: Record<string, unknown>) => (
      <Modal.Root {...props} renderTrigger={(trigger) => <Button {...trigger}>Review import</Button>}>
        <Modal.Overlay />
        <Modal.Content>
          <Modal.Header>
            <Modal.Title>Review import</Modal.Title>
            <Modal.CloseButton />
          </Modal.Header>
          <Modal.Body>18 records are ready for review.</Modal.Body>
        </Modal.Content>
      </Modal.Root>
    ),
    {},
    ["onOpenedChange", "onClose"],
  ),
  name: "ModalRoot",
  tags: ["!dev"],
};
export const ModalTitle = {
  ...story(
    "ModalTitle",
    (props: Record<string, unknown>) => (
      <Modal.Root renderTrigger={(trigger) => <Button {...trigger}>Review import</Button>}>
        <Modal.Overlay />
        <Modal.Content>
          <Modal.Header>
            <Modal.Title {...props} />
            <Modal.CloseButton />
          </Modal.Header>
          <Modal.Body>18 records are ready for review.</Modal.Body>
        </Modal.Content>
      </Modal.Root>
    ),
    { children: "Review import" },
    [],
  ),
  name: "ModalTitle",
  tags: ["!dev"],
};
function Stacked(props: Record<string, unknown>) {
  const opener = useRef<HTMLButtonElement>(null);
  return (
    <Modal.Stack {...props}>
      <Modal
        stackId="overview"
        onExitTransitionEnd={() => opener.current?.focus()}
        title="Review import"
        renderTrigger={(trigger) => (
          <Button ref={opener} {...trigger}>
            Review import
          </Button>
        )}
      >
        <Modal
          stackId="details"
          title="Changes"
          renderTrigger={(trigger) => (
            <Button data-autofocus {...trigger}>
              Check changes
            </Button>
          )}
        >
          16 new observations and two updates.
        </Modal>
      </Modal>
    </Modal.Stack>
  );
}
export const ModalStack = {
  ...story("Modal.Stack", Stacked, {}, []),
  name: "Modal.Stack",
  tags: ["!dev"],
};
