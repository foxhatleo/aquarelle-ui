import { ActionIcon } from "@aquarelle-ui/react";
import { BookmarkSimpleIcon, MinusIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { gallery, recommended, sizes } from "../catalog/gallery";
import { bookmark } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./action-icon";
export default {
  title: "Components/Actions/ActionIcon",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "ActionIcon",
      Example,
      Gallery: gallery(
        (look, value) => (
          <ActionIcon aria-label={"Add station, " + value} {...look}>
            <PlusIcon weight="bold" />
          </ActionIcon>
        ),
        { variant: recommended, size: sizes },
      ),
      description: "Use a single recognizable symbol for a frequent action in tight spaces.",
      guidance:
        "Use an icon that people already know, and write out any other action. Pass it without a size, and it fits the button. Sizes are as high as those of Button. `neutral` suits an action that should stay in the background. While loading, the button keeps focus and ignores clicks, so report the result in a visible status. Set `color` to `danger` when activation loses something.",
      accessibility:
        "Give it an accessible name, even when a tooltip shows one. For a toggle, keep the name the same and report the state with `aria-pressed`.",
      alternatives: { Button: "the action needs words to be clear", CloseButton: "the press closes a panel or a card" },
      related: ["Button", "Tooltip", "CloseButton"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("ActionIcon", Example, defaults, ["onClick"]) } satisfies StoryObj;
export const Loading = { ...Playground, args: { ...Playground.args, loading: true } };
export const Danger = story(
  "ActionIcon",
  (props: Parameters<typeof Example>[0]) => (
    <Example {...props}>
      <TrashIcon weight="bold" />
    </Example>
  ),
  { "aria-label": "Delete station", color: "danger", variant: "subtle" },
  ["onClick"],
);
export const Bookmark = {
  ...story(
    "ActionIcon",
    (props: Parameters<typeof Example>[0]) => (
      <Example {...props}>
        <BookmarkSimpleIcon weight={props?.["aria-pressed"] ? "fill" : "bold"} />
      </Example>
    ),
    { ...defaults, "aria-label": "Bookmark", "aria-pressed": false },
    ["onClick"],
    {
      controls: { "aria-pressed": { control: "boolean" } },
      adapt: (props, update) => ({
        ...props,
        onClick: (event: unknown) => {
          if (typeof props.onClick === "function") props.onClick(event);
          update({ "aria-pressed": !props["aria-pressed"] });
        },
      }),
    },
  ),
  play: bookmark,
};
function Counter({ children, ...props }: Parameters<typeof ActionIcon.GroupSection>[0]) {
  const [value, setValue] = useState(100);
  return (
    <ActionIcon.Group>
      <ActionIcon
        aria-label="Zoom out"
        aria-disabled={value <= 50}
        data-disabled={value <= 50}
        onClick={() => {
          if (value > 50) setValue(value - 10);
        }}
      >
        <MinusIcon weight="bold" />
      </ActionIcon>
      <ActionIcon.GroupSection aria-live="polite" {...props}>
        <bdi dir="auto">
          {children && <>{children} </>}
          {value}%
        </bdi>
      </ActionIcon.GroupSection>
      <ActionIcon
        aria-label="Zoom in"
        aria-disabled={value >= 200}
        data-disabled={value >= 200}
        onClick={() => {
          if (value < 200) setValue(value + 10);
        }}
      >
        <PlusIcon weight="bold" />
      </ActionIcon>
    </ActionIcon.Group>
  );
}
export const ActionIconGroupSection = {
  ...story("ActionIcon.GroupSection", Counter, {}, []),
  name: "ActionIcon.GroupSection",
  tags: ["!dev"],
};
