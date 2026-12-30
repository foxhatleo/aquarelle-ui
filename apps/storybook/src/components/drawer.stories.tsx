import { Button, Checkbox, Drawer } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRef, useState } from "react";

import { dialog } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./drawer";
export default {
  title: "Components/Overlays/Drawer",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Drawer",
      Example,
      description: "Open a side panel for filters or supporting information.",
      guidance:
        "Name the panel with its `title`. End it with an element of the class `aq-dialog-footer`, which keeps its actions in view. To hold them at the bottom of a short panel, make `content` and `body` flex columns with `styles` and let the body grow, as in the Footer story. The provider names the close button, so translate it there with `labels.close`.",
      accessibility: "Tab stays inside the panel. Escape closes it and returns focus to the button that opened it.",
      alternatives: {
        Modal: "the task needs full attention",
        Popover: "a few details fit beside their button",
        AppShell: "the panel is the navigation of the whole app",
      },
      related: ["Modal", "Popover", "AppShell"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Drawer", Example, defaults, ["onOpenedChange", "onClose"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: dialog };

// A column keeps the footer at the bottom of a short panel. In an app, keep these rules in its stylesheet.
const column = `.filter-panel, .filter-panel-body { display: flex; flex-direction: column }
.filter-panel-body { flex-grow: 1 }`;
function Filters() {
  const [opened, setOpened] = useState(false);
  const [coastal, setCoastal] = useState(false);
  return (
    <Drawer
      title="Filters"
      opened={opened}
      onOpenedChange={setOpened}
      renderTrigger={(trigger) => <Button {...trigger}>Show filters{coastal ? " (1)" : ""}</Button>}
      classNames={{ content: "filter-panel", body: "filter-panel-body" }}
    >
      <style href="filter-panel" precedence="low">
        {column}
      </style>
      <Checkbox
        label="Coastal stations only"
        checked={coastal}
        onChange={(event) => setCoastal(event.currentTarget.checked)}
      />
      <div className="aq-dialog-footer">
        <Button variant="default" disabled={!coastal} onClick={() => setCoastal(false)}>
          Clear
        </Button>
        <Button onClick={() => setOpened(false)}>Done</Button>
      </div>
    </Drawer>
  );
}
/** The actions stay at the bottom of the panel, near the thumb on a phone. */
export const Footer: StoryObj = { render: () => <Filters /> };

export const DrawerBody = {
  ...story(
    "DrawerBody",
    (props: Record<string, unknown>) => (
      <Drawer.Root renderTrigger={(trigger) => <Button {...trigger}>Show filters</Button>}>
        <Drawer.Overlay />
        <Drawer.Content>
          <Drawer.Header>
            <Drawer.Title>Filters</Drawer.Title>
            <Drawer.CloseButton />
          </Drawer.Header>
          <Drawer.Body {...props} />
        </Drawer.Content>
      </Drawer.Root>
    ),
    { children: "Showing all stations." },
    [],
  ),
  name: "DrawerBody",
  tags: ["!dev"],
};
export const DrawerCloseButton = {
  ...story(
    "DrawerCloseButton",
    (props: Record<string, unknown>) => (
      <Drawer.Root renderTrigger={(trigger) => <Button {...trigger}>Show filters</Button>}>
        <Drawer.Overlay />
        <Drawer.Content>
          <Drawer.Header>
            <Drawer.Title>Filters</Drawer.Title>
            <Drawer.CloseButton {...props} />
          </Drawer.Header>
          <Drawer.Body>Showing all stations.</Drawer.Body>
        </Drawer.Content>
      </Drawer.Root>
    ),
    {},
    ["onClick"],
  ),
  name: "DrawerCloseButton",
  tags: ["!dev"],
};
export const DrawerContent = {
  ...story(
    "DrawerContent",
    (props: Record<string, unknown>) => (
      <Drawer.Root renderTrigger={(trigger) => <Button {...trigger}>Show filters</Button>}>
        <Drawer.Overlay />
        <Drawer.Content {...props}>
          <Drawer.Header>
            <Drawer.Title>Filters</Drawer.Title>
            <Drawer.CloseButton />
          </Drawer.Header>
          <Drawer.Body>Showing all stations.</Drawer.Body>
        </Drawer.Content>
      </Drawer.Root>
    ),
    {},
    [],
  ),
  name: "DrawerContent",
  tags: ["!dev"],
};
export const DrawerHeader = {
  ...story(
    "DrawerHeader",
    (props: Record<string, unknown>) => (
      <Drawer.Root renderTrigger={(trigger) => <Button {...trigger}>Show filters</Button>}>
        <Drawer.Overlay />
        <Drawer.Content>
          <Drawer.Header {...props}>
            <Drawer.Title>Filters</Drawer.Title>
            <Drawer.CloseButton />
          </Drawer.Header>
          <Drawer.Body>Showing all stations.</Drawer.Body>
        </Drawer.Content>
      </Drawer.Root>
    ),
    {},
    [],
  ),
  name: "DrawerHeader",
  tags: ["!dev"],
};
export const DrawerOverlay = {
  ...story(
    "DrawerOverlay",
    (props: Record<string, unknown>) => (
      <Drawer.Root renderTrigger={(trigger) => <Button {...trigger}>Show filters</Button>}>
        <Drawer.Overlay {...props} />
        <Drawer.Content>
          <Drawer.Header>
            <Drawer.Title>Filters</Drawer.Title>
            <Drawer.CloseButton />
          </Drawer.Header>
          <Drawer.Body>Showing all stations.</Drawer.Body>
        </Drawer.Content>
      </Drawer.Root>
    ),
    {},
    [],
  ),
  name: "DrawerOverlay",
  tags: ["!dev"],
};
export const DrawerRoot = {
  ...story(
    "DrawerRoot",
    (props: Record<string, unknown>) => (
      <Drawer.Root {...props} renderTrigger={(trigger) => <Button {...trigger}>Show filters</Button>}>
        <Drawer.Overlay />
        <Drawer.Content>
          <Drawer.Header>
            <Drawer.Title>Filters</Drawer.Title>
            <Drawer.CloseButton />
          </Drawer.Header>
          <Drawer.Body>Showing all stations.</Drawer.Body>
        </Drawer.Content>
      </Drawer.Root>
    ),
    {},
    ["onOpenedChange", "onClose"],
  ),
  name: "DrawerRoot",
  tags: ["!dev"],
};
export const DrawerTitle = {
  ...story(
    "DrawerTitle",
    (props: Record<string, unknown>) => (
      <Drawer.Root renderTrigger={(trigger) => <Button {...trigger}>Show filters</Button>}>
        <Drawer.Overlay />
        <Drawer.Content>
          <Drawer.Header>
            <Drawer.Title {...props} />
            <Drawer.CloseButton />
          </Drawer.Header>
          <Drawer.Body>Showing all stations.</Drawer.Body>
        </Drawer.Content>
      </Drawer.Root>
    ),
    { children: "Filters" },
    [],
  ),
  name: "DrawerTitle",
  tags: ["!dev"],
};
function Stacked(props: Record<string, unknown>) {
  const opener = useRef<HTMLButtonElement>(null);
  return (
    <Drawer.Stack {...props}>
      <Drawer
        stackId="overview"
        onExitTransitionEnd={() => opener.current?.focus()}
        title="Filters"
        renderTrigger={(trigger) => (
          <Button ref={opener} {...trigger}>
            Show filters
          </Button>
        )}
      >
        <Drawer
          stackId="details"
          title="Region"
          renderTrigger={(trigger) => (
            <Button data-autofocus {...trigger}>
              Region details
            </Button>
          )}
        >
          North Jetty and Salt Marsh belong to the coastal region.
        </Drawer>
      </Drawer>
    </Drawer.Stack>
  );
}
export const DrawerStack = {
  ...story("Drawer.Stack", Stacked, {}, []),
  name: "Drawer.Stack",
  tags: ["!dev"],
};
