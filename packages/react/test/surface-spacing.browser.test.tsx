import type { ReactNode } from "react";
import { expect, test } from "vitest";

import "../src/data/styles.css";
import "../src/editorial/styles.css";
import "../src/feedback/styles.css";
import { DataTable } from "../src/data/index.js";
import { Callout } from "../src/editorial/index.js";
import { NotificationQueue } from "../src/feedback/index.js";
import {
  Alert,
  Card,
  EmptyState,
  Fieldset,
  Grid,
  Group,
  HoverCard,
  Menu,
  Modal,
  Paper,
  Popover,
  Radio,
  SimpleGrid,
  Stack,
  TextInput,
} from "../src/index.js";
import { all, one } from "./contrast.js";
import { render } from "./render.js";

const open = { defaultOpened: true, transitionProps: { duration: 0 } };
const target = <button type="button">Open</button>;
const words = "Calm";
/** Each surface as it comes, with the padding that the system gives it. */
const surfaces: Record<string, { show: ReactNode; box: string; padding: number }> = {
  Paper: { show: <Paper>{words}</Paper>, box: ".mantine-Paper-root", padding: 16 },
  Card: { show: <Card>{words}</Card>, box: ".mantine-Card-root", padding: 16 },
  Fieldset: { show: <Fieldset>{words}</Fieldset>, box: "fieldset", padding: 16 },
  "filled Fieldset": { show: <Fieldset variant="filled">{words}</Fieldset>, box: "fieldset", padding: 16 },
  EmptyState: {
    show: (
      <EmptyState title="Empty" order={2}>
        {words}
      </EmptyState>
    ),
    box: ".aq-empty",
    padding: 24,
  },
  "compact Paper": { show: <Paper p="sm">{words}</Paper>, box: ".mantine-Paper-root", padding: 12 },
  "compact Card": { show: <Card padding="sm">{words}</Card>, box: ".mantine-Card-root", padding: 12 },
  Alert: { show: <Alert title="Late">{words}</Alert>, box: ".aq-alert", padding: 12 },
  Callout: { show: <Callout title="Late">{words}</Callout>, box: ".aq-callout", padding: 12 },
  "Radio.Card": { show: <Radio.Card value="calm">{words}</Radio.Card>, box: ".aq-choice-card", padding: 12 },
  notice: {
    show: <NotificationQueue defaultItems={[{ id: "a", tone: "info", message: words }]} />,
    box: ".aq-notices > li",
    padding: 12,
  },
  "table message": {
    show: <DataTable caption="Tide" rows={[]} columns={[]} getId={String} error="Offline" />,
    box: ".aq-message",
    padding: 12,
  },
  Popover: {
    show: (
      <Popover {...open}>
        <Popover.Target>{target}</Popover.Target>
        <Popover.Dropdown>{words}</Popover.Dropdown>
      </Popover>
    ),
    box: ".mantine-Popover-dropdown",
    padding: 12,
  },
  HoverCard: {
    show: (
      <HoverCard {...open}>
        <HoverCard.Target>{target}</HoverCard.Target>
        <HoverCard.Dropdown>{words}</HoverCard.Dropdown>
      </HoverCard>
    ),
    box: ".mantine-HoverCard-dropdown",
    padding: 12,
  },
  Menu: {
    show: (
      <Menu {...open}>
        <Menu.Target>{target}</Menu.Target>
        <Menu.Dropdown>
          <Menu.Item>{words}</Menu.Item>
        </Menu.Dropdown>
      </Menu>
    ),
    box: ".mantine-Menu-dropdown",
    padding: 4,
  },
};
const sides = (style: CSSStyleDeclaration) => [
  style.paddingTop,
  style.paddingRight,
  style.paddingBottom,
  style.paddingLeft,
];

for (const [name, { show, box, padding }] of Object.entries(surfaces))
  test(`the space inside a ${name} is ${padding}px on every side`, async () => {
    await render(show);
    await expect.poll(() => document.querySelector(box)).not.toBeNull();
    expect(sides(getComputedStyle(document.querySelector(box)!))).toEqual(Array(4).fill(padding + "px"));
  });

test("the default gaps of a layout are smaller than the padding of a panel", async () => {
  await render(
    [Stack, Group, Grid, SimpleGrid].map((Layout, index) => (
      <Layout key={index} data-testid={"layout" + index}>
        {words}
      </Layout>
    )),
  );
  for (const layout of all("[data-testid=layout0], [data-testid=layout1], [data-testid=layout3]"))
    expect([layout.className, getComputedStyle(layout).rowGap]).toEqual([layout.className, "12px"]);
  const inner = document.querySelector("[data-testid=layout2] .mantine-Grid-inner")!;
  expect(getComputedStyle(inner).rowGap).toBe("12px");
});

test("a surface inside another component keeps the padding of that component", async () => {
  await render(
    <>
      <Modal title="Notes" {...open} />
      <Fieldset variant="unstyled" data-testid="bare">
        {words}
      </Fieldset>
      <Paper p={0} data-testid="none">
        {words}
      </Paper>
      <Paper className="mantine-active" data-testid="helper">
        {words}
      </Paper>
    </>,
  );
  await expect.poll(() => document.querySelector(".mantine-Modal-content")).not.toBeNull();
  for (const element of [document.querySelector(".mantine-Modal-content")!, one("bare"), one("none")])
    expect(sides(getComputedStyle(element))).toEqual(Array(4).fill("0px"));
  expect(sides(getComputedStyle(one("helper")))).toEqual(Array(4).fill("16px"));
});

for (const direction of ["ltr", "rtl"] as const)
  test(`the first field of a fieldset is about as far from the edge as its sides in ${direction}`, async () => {
    await render(
      <Fieldset legend="Site">
        <TextInput label="Station" />
      </Fieldset>,
      { direction },
    );
    const [frame, legend, field] = ["fieldset", "legend", ".aq-field"].map((selector) =>
      document.querySelector(selector)!.getBoundingClientRect(),
    );
    expect(field!.top - legend!.bottom).toBeCloseTo(8, 0);
    expect(field!.left - frame!.left).toBeCloseTo(17, 0);
    expect(frame!.bottom - field!.bottom).toBeCloseTo(17, 0);
  });
