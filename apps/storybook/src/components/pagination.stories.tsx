import { Group, Pagination } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { paginate } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./pagination";
export default {
  title: "Components/Navigation/Pagination",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Pagination",
      Example,
      description: "Move through numbered pages of results.",
      guidance:
        "Page numbers start at one. Go back to the first page when a filter changes the results. Numbers have no boxes, so use `gap={2}` in a group of your own.",
      accessibility:
        "Name the surrounding navigation. The provider names the icon controls, so translate them there with `labels.pagination`. Label the parts yourself when you compose them.",
      alternatives: {
        DataTable: "the results are rows of a table, which has pages of its own",
        Stepper: "the pages are steps of one task",
      },
      related: ["DataTable", "ButtonGroup"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Pagination", Example, defaults, ["onChange"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: paginate };

export const PaginationRoot = {
  ...story(
    "Pagination.Root",
    (props: Record<string, unknown>) => (
      <Pagination.Root total={12} defaultValue={4} {...props}>
        <Group gap={2}>
          <Pagination.Items />
        </Group>
      </Pagination.Root>
    ),
    {},
    ["onChange"],
  ),
  name: "Pagination.Root",
  tags: ["!dev"],
};
export const PaginationControl = {
  ...story(
    "Pagination.Control",
    (props: Record<string, unknown>) => (
      <Pagination.Root total={12} defaultValue={4}>
        <Group gap={2}>
          <Pagination.Control {...props} />
        </Group>
      </Pagination.Root>
    ),
    { children: "4" },
    ["onClick"],
  ),
  name: "Pagination.Control",
  tags: ["!dev"],
};
export const PaginationDots = {
  ...story(
    "Pagination.Dots",
    (props: Record<string, unknown>) => (
      <Pagination.Root total={12} defaultValue={4}>
        <Group gap={2}>
          <Pagination.Dots {...props} />
        </Group>
      </Pagination.Root>
    ),
    {},
    [],
  ),
  name: "Pagination.Dots",
  tags: ["!dev"],
};
export const PaginationFirst = {
  ...story(
    "Pagination.First",
    (props: Record<string, unknown>) => (
      <Pagination.Root total={12} defaultValue={4}>
        <Group gap={2}>
          <Pagination.First aria-label="First page" {...props} />
          <Pagination.Label />
        </Group>
      </Pagination.Root>
    ),
    {},
    ["onClick"],
  ),
  name: "Pagination.First",
  tags: ["!dev"],
};
export const PaginationLast = {
  ...story(
    "Pagination.Last",
    (props: Record<string, unknown>) => (
      <Pagination.Root total={12} defaultValue={4}>
        <Group gap={2}>
          <Pagination.Last aria-label="Last page" {...props} />
          <Pagination.Label />
        </Group>
      </Pagination.Root>
    ),
    {},
    ["onClick"],
  ),
  name: "Pagination.Last",
  tags: ["!dev"],
};
export const PaginationNext = {
  ...story(
    "Pagination.Next",
    (props: Record<string, unknown>) => (
      <Pagination.Root total={12} defaultValue={4}>
        <Group gap={2}>
          <Pagination.Next aria-label="Next page" {...props} />
          <Pagination.Label />
        </Group>
      </Pagination.Root>
    ),
    {},
    ["onClick"],
  ),
  name: "Pagination.Next",
  tags: ["!dev"],
};
export const PaginationPrevious = {
  ...story(
    "Pagination.Previous",
    (props: Record<string, unknown>) => (
      <Pagination.Root total={12} defaultValue={4}>
        <Group gap={2}>
          <Pagination.Previous aria-label="Previous page" {...props} />
          <Pagination.Label />
        </Group>
      </Pagination.Root>
    ),
    {},
    ["onClick"],
  ),
  name: "Pagination.Previous",
  tags: ["!dev"],
};
export const PaginationItems = {
  ...story(
    "Pagination.Items",
    (props: Record<string, unknown>) => (
      <Pagination.Root total={12} defaultValue={4}>
        <Group gap={2}>
          <Pagination.Items {...props} />
        </Group>
      </Pagination.Root>
    ),
    {},
    [],
  ),
  name: "Pagination.Items",
  tags: ["!dev"],
};
export const PaginationLabel = {
  ...story(
    "Pagination.Label",
    (props: Record<string, unknown>) => (
      <Pagination.Root total={12} defaultValue={4}>
        <Group gap={2}>
          <Pagination.Previous aria-label="Previous page" />
          <Pagination.Label display="flex" dir="auto" {...props} />
          <Pagination.Next aria-label="Next page" />
        </Group>
      </Pagination.Root>
    ),
    {},
    [],
  ),
  name: "Pagination.Label",
  tags: ["!dev"],
};
