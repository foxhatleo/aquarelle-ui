import { durations, motion } from "@aquarelle-ui/tokens";
import type { ReactNode } from "react";
import { expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import { NotificationQueue } from "../src/feedback/index.js";
import {
  Accordion,
  ActionIcon,
  Burger,
  Button,
  Drawer,
  HoverCard,
  Menu,
  Modal,
  ModalContent,
  ModalOverlay,
  ModalRoot,
  NavLink,
  Popover,
  Progress,
  SegmentedControl,
  Select,
  Spoiler,
  Stepper,
  Tooltip,
} from "../src/index.js";
import { Disclosure } from "../src/motion/index.js";
import { allowSystemMotion, MovingParts, parts } from "./moving-parts.js";
import { render } from "./render.js";

import "../src/feedback/styles.css";

const seconds = (value: number) => value / 1000 + "s";
const curve = "cubic-bezier(0.22, 1, 0.36, 1)";
/** Browsers write the same curve in different ways, so let this one write the token. */
function written(value: string) {
  const probe = document.body.appendChild(document.createElement("i"));
  probe.style.transitionTimingFunction = value;
  const result = getComputedStyle(probe).transitionTimingFunction;
  probe.remove();
  return result;
}
interface Run {
  part: string;
  property: string;
  duration: string;
  curve: string;
}
/** Collect the transitions that start until the test ends. */
function record() {
  const runs: Run[] = [];
  const note = ({ target, propertyName }: TransitionEvent) => {
    if (!(target instanceof Element)) return;
    const style = getComputedStyle(target);
    const at = style.transitionProperty.split(", ").indexOf(propertyName);
    const lengths = style.transitionDuration.split(", ");
    runs.push({
      part: target.getAttribute("class") ?? target.tagName,
      property: propertyName,
      duration: lengths[Math.max(at, 0) % lengths.length]!,
      curve: style.transitionTimingFunction.split(/, (?![^(]*\))/)[0]!,
    });
  };
  document.addEventListener("transitionrun", note);
  onTestFinished(() => document.removeEventListener("transitionrun", note));
  return (part: string) => runs.filter((run) => run.part.includes(part));
}
const timing = (runs: Run[]) => [...new Set(runs.map((run) => `${run.duration} ${run.curve}`))];

test("the token curve reads the same in this browser", () => {
  expect(written(motion.ease)).toBe(curve);
});

test("every part moves at a shared speed on the shared curve", async () => {
  await allowSystemMotion();
  await render(<MovingParts />);
  // These two appear once Mantine has measured the page.
  for (const late of [".aq-segment-mark[data-initialized]", ".mantine-ScrollArea-thumb"])
    await expect.poll(() => document.querySelector(late), { message: late }).not.toBeNull();
  const shared = Object.values(durations).map(seconds);
  const moving = parts().filter((part) => part.durations.length > 0);
  expect(moving.length).toBeGreaterThan(20);
  const odd = moving.filter(
    (part) => part.durations.some((value) => !shared.includes(value)) || part.curves.some((value) => value !== curve),
  );
  expect(odd.map(({ name, durations: lengths, curves }) => [name, ...lengths, ...curves].join(" "))).toEqual([]);
});

const [fast, standard, overlay] = [durations.fast, durations.standard, durations.overlay].map(
  (value) => `${seconds(value)} ${curve}`,
);
const layers: { name: string; view: ReactNode; part: string; time: string; hover?: boolean }[] = [
  {
    name: "Modal",
    view: <Modal title="Notes" renderTrigger={(props) => <Button {...props}>Open</Button>} />,
    part: "mantine-Modal-content",
    time: overlay!,
  },
  {
    name: "Modal backdrop",
    view: <Modal title="Notes" renderTrigger={(props) => <Button {...props}>Open</Button>} />,
    part: "mantine-Modal-overlay",
    time: overlay!,
  },
  {
    name: "ModalRoot",
    view: (
      <ModalRoot renderTrigger={(props) => <Button {...props}>Open</Button>}>
        <ModalOverlay />
        <ModalContent aria-label="Notes" />
      </ModalRoot>
    ),
    part: "mantine-Modal-content",
    time: overlay!,
  },
  {
    name: "Drawer",
    view: <Drawer title="Notes" renderTrigger={(props) => <Button {...props}>Open</Button>} />,
    part: "mantine-Drawer-content",
    time: overlay!,
  },
  {
    name: "Menu",
    view: (
      <Menu>
        <Menu.Target>
          <Button>Open</Button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item>Copy</Menu.Item>
        </Menu.Dropdown>
      </Menu>
    ),
    part: "mantine-Menu-dropdown",
    time: standard!,
  },
  {
    name: "Popover",
    view: (
      <Popover>
        <Popover.Target>
          <Button>Open</Button>
        </Popover.Target>
        <Popover.Dropdown>Calm</Popover.Dropdown>
      </Popover>
    ),
    part: "mantine-Popover-dropdown",
    time: standard!,
  },
  {
    name: "HoverCard",
    view: (
      <HoverCard>
        <HoverCard.Target>
          <Button>Open</Button>
        </HoverCard.Target>
        <HoverCard.Dropdown>Calm</HoverCard.Dropdown>
      </HoverCard>
    ),
    part: "mantine-HoverCard-dropdown",
    time: standard!,
    hover: true,
  },
  {
    name: "Tooltip",
    view: (
      <Tooltip label="Calm">
        <Button>Open</Button>
      </Tooltip>
    ),
    part: "mantine-Tooltip-tooltip",
    time: fast!,
    hover: true,
  },
];
test.for(layers)("$name opens at its shared speed", async ({ view, part, time, hover }) => {
  await allowSystemMotion();
  await render(view);
  const ran = record();
  const trigger = page.getByRole("button", { name: "Open" });
  await (hover ? userEvent.hover(trigger) : userEvent.click(trigger));
  await expect.poll(() => timing(ran(part))).toEqual([time]);
});

test("a dialog moves down by a small step, and a drawer still comes from its side", async () => {
  await allowSystemMotion();
  const { rerender } = await render(<Modal keepMounted opened={false} onClose={() => {}} title="Notes" />);
  await rerender(<Modal keepMounted opened onClose={() => {}} title="Notes" />);
  const start = async (selector: string) => {
    const find = () =>
      document
        .querySelector(selector)
        ?.getAnimations()
        .find((animation) => (animation as CSSTransition).transitionProperty === "transform");
    await expect.poll(find).toBeDefined();
    return (find()!.effect as KeyframeEffect).getKeyframes()[0]!.transform;
  };
  expect(await start(".mantine-Modal-content")).toMatch(/^translateY\(-(0\.5rem|8px)\)$/);
  await rerender(<Drawer opened={false} onClose={() => {}} title="Notes" position="right" />);
  await rerender(<Drawer opened onClose={() => {}} title="Notes" position="right" />);
  expect(await start(".mantine-Drawer-content")).toMatch(/^translateX\(100%\)$/);
});

test("an accordion, a spoiler and a link group open like a Disclosure", async () => {
  await allowSystemMotion();
  await render(
    <>
      <Accordion>
        <Accordion.Item value="tide">
          <Accordion.Control>Tide</Accordion.Control>
          <Accordion.Panel>Calm</Accordion.Panel>
        </Accordion.Item>
      </Accordion>
      <Spoiler maxHeight={20} showLabel="More" hideLabel="Less">
        <div style={{ blockSize: 90 }}>Notes</div>
      </Spoiler>
      <Disclosure label="Details">Calm</Disclosure>
      <NavLink label="Coast" component="button">
        <NavLink href="#reef" label="Reef" />
      </NavLink>
    </>,
  );
  const ran = record();
  for (const name of ["Tide", "More", "Details", "Coast"]) await userEvent.click(page.getByRole("button", { name }));
  for (const part of ["Accordion-panel", "Accordion-chevron", "Spoiler-content", "aq-reveal", "NavLink-collapse"])
    await expect.poll(() => timing(ran(part)), { message: part }).toEqual([standard]);
  const chevron = document.querySelector(".aq-disclosure svg")!;
  expect(getComputedStyle(chevron).transitionDuration).toBe(seconds(durations.standard));
});

const busy = (on: boolean) => (
  <>
    <Button loading={on}>Save</Button>
    <ActionIcon loading={on} aria-label="Add" />
    <Stepper active={on ? 1 : 0}>
      <Stepper.Step label="Choose" />
      <Stepper.Step label="Review" />
    </Stepper>
  </>
);
const marks = ["Button-loader", "ActionIcon-loader", "Stepper-stepCompletedIcon"].map((part) => "mantine-" + part);
test("a loader and the mark of a finished step come and go at the speed of feedback", async () => {
  await allowSystemMotion();
  const { rerender } = await render(busy(false));
  for (const on of [true, false]) {
    const ran = record();
    // Whether each part got to its end, or was removed on the way.
    const ended: string[] = [];
    const note = ({ target }: TransitionEvent) => void ended.push((target as Element).className);
    document.addEventListener("transitionend", note);
    onTestFinished(() => document.removeEventListener("transitionend", note));
    await rerender(busy(on));
    for (const part of marks) {
      await expect.poll(() => timing(ran(part)), { message: part }).toEqual([fast]);
      await expect.poll(() => ended.some((name) => name.includes(part)), { message: part }).toBe(true);
      await expect.poll(() => document.querySelectorAll("." + part).length, { message: part }).toBe(on ? 1 : 0);
    }
  }
});

test("a new notice fades in at the speed of feedback", async () => {
  await allowSystemMotion();
  await render(<NotificationQueue label="Notices" items={[{ id: "saved", tone: "success", message: "Saved" }]} />);
  const { transitionProperty, transitionDuration, transitionTimingFunction } = getComputedStyle(
    document.querySelector(".aq-notices > li")!,
  );
  expect([transitionProperty, `${transitionDuration} ${transitionTimingFunction}`]).toEqual(["opacity", fast]);
});

test("a list of choices still opens at once", async () => {
  await allowSystemMotion();
  await render(<Select label="Region" data={["Coast", "Reef"]} />);
  const ran = record();
  await userEvent.click(page.getByRole("combobox", { name: "Region" }));
  await expect.element(page.getByRole("option", { name: "Reef" })).toBeVisible();
  expect(ran("mantine-Select-dropdown")).toEqual([]);
});

test("the timing of a theme option still wins", async () => {
  const slow = { transitionDuration: 400 };
  const components = {
    SegmentedControl: { defaultProps: { ...slow, transitionTimingFunction: "linear" } },
    Burger: { defaultProps: slow },
    ProgressRoot: { defaultProps: slow },
    Popover: { defaultProps: { transitionProps: { transition: "pop", duration: 400 } } },
  };
  await allowSystemMotion();
  await render(
    <>
      <SegmentedControl aria-label="View" data={["List", "Map"]} />
      <Burger aria-label="Menu" />
      <Progress value={40} aria-label="Upload" />
      <Popover defaultOpened>
        <Popover.Target>
          <Button>Open</Button>
        </Popover.Target>
        <Popover.Dropdown>Calm</Popover.Dropdown>
      </Popover>
    </>,
    { extendTheme: { components } },
  );
  const durationOf = (selector: string) => getComputedStyle(document.querySelector(selector)!).transitionDuration;
  await expect.element(page.getByText("Calm")).toBeVisible();
  for (const part of [".aq-segment-label", ".aq-segment-mark", ".mantine-Burger-burger", ".mantine-Progress-section"])
    await expect.poll(() => durationOf(part), { message: part }).toBe("0.4s");
  expect(durationOf(".mantine-Popover-dropdown")).toBe("0.4s");
  const label = document.querySelector(".aq-segment-label")!;
  expect(getComputedStyle(label).transitionTimingFunction).toBe("linear");
});
