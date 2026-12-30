import { durations } from "@aquarelle-ui/tokens";
import { expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import {
  Accordion,
  ActionIcon,
  Button,
  CloseButton,
  Modal,
  NavLink,
  Pagination,
  Skeleton,
  Stepper,
  Switch,
  Tabs,
} from "../src/index.js";
import { allowSystemMotion, MovingParts, parts } from "./moving-parts.js";
import { render } from "./render.js";

test("reduced motion leaves nothing moving but the loader, and work of unknown length only pulses", async () => {
  await render(<MovingParts />);
  // Mantine draws this mark once it has measured the page.
  await expect.poll(() => document.querySelector(".aq-segment-mark[data-initialized]")).not.toBeNull();
  // Mantine keeps its inline transitions in the markup, but no longer starts them. The next test checks that.
  const timed = parts().filter((part) => part.durations.length > 0 && !part.inline);
  expect(timed.map(({ name }) => name)).toEqual([]);
  const animated = parts().filter((part) => part.animation !== "none");
  expect(animated.length).toBeGreaterThan(0);
  const others = animated.filter(({ name }) => !name.includes("mantine-Loader-root"));
  expect(others.map(({ animation }) => animation)).toEqual(["aq-waiting", "aq-waiting"]);
  for (const piece of document.querySelectorAll(".aq-waiting")) {
    const { effect } = piece.getAnimations()[0]!;
    const changed = (effect as KeyframeEffect).getKeyframes().flatMap((frame) => Object.keys(frame));
    expect(changed).toContain("opacity");
    expect(changed).not.toContain("clipPath");
    expect(changed).not.toContain("strokeDashoffset");
  }
});

test("normal motion keeps the pulse of a placeholder", async () => {
  await allowSystemMotion();
  const { container } = await render(<Skeleton h={20} />);
  expect(getComputedStyle(container.querySelector(".aq-skeleton")!, "::after").animationName).not.toBe("none");
});

test("an application's own transition survives reduced motion", async () => {
  await render(
    <>
      <style>{".own { transition: opacity 1s }"}</style>
      <Button className="own">Save</Button>
      <div className="own" data-testid="plain" />
    </>,
  );
  for (const element of document.querySelectorAll(".own"))
    expect(getComputedStyle(element).transitionDuration).toBe("1s");
});

const controls = [
  { part: "aq-button", view: <Button variant="default">Save</Button> },
  { part: "aq-action", view: <ActionIcon variant="subtle" aria-label="Add" /> },
  { part: "aq-close", view: <CloseButton /> },
  {
    part: "aq-tab",
    view: (
      <Tabs>
        <Tabs.List>
          <Tabs.Tab value="log">Log</Tabs.Tab>
        </Tabs.List>
      </Tabs>
    ),
  },
  { part: "aq-nav-link", view: <NavLink label="Coast" /> },
  {
    part: "aq-accordion-control",
    view: (
      <Accordion>
        <Accordion.Item value="tide">
          <Accordion.Control>Tide</Accordion.Control>
        </Accordion.Item>
      </Accordion>
    ),
  },
  { part: "aq-page", view: <Pagination total={3} value={1} /> },
];
test.for(controls)("$part fades to its hovered fill like a button", async ({ part, view }) => {
  await allowSystemMotion();
  const { container } = await render(view);
  const control = [...container.querySelectorAll("." + part)].at(-1)!;
  const ran: string[] = [];
  const note = ({ target, propertyName }: TransitionEvent) => {
    if (target !== control) return;
    const { transitionDuration, transitionTimingFunction } = getComputedStyle(control);
    ran.push(
      [propertyName, transitionDuration.split(", ")[0], transitionTimingFunction.split(/, (?![^(]*\))/)[0]].join(" "),
    );
  };
  document.addEventListener("transitionrun", note);
  onTestFinished(() => document.removeEventListener("transitionrun", note));
  await userEvent.hover(control);
  await expect.poll(() => ran).toContain(`background-color ${durations.fast / 1000}s cubic-bezier(0.22, 1, 0.36, 1)`);
});

test("nothing moves on the way under reduced motion", async () => {
  const view = (busy: boolean) => (
    <>
      <Accordion>
        <Accordion.Item value="tide">
          <Accordion.Control>Tide</Accordion.Control>
          <Accordion.Panel>Calm</Accordion.Panel>
        </Accordion.Item>
      </Accordion>
      <Switch label="Alerts" />
      <Modal title="Notes" defaultOpened renderTrigger={(props) => <Button {...props}>Open</Button>} />
      <Button loading={busy}>Save</Button>
      <ActionIcon loading={busy} aria-label="Add" />
      <Stepper active={busy ? 1 : 0}>
        <Stepper.Step label="Choose" />
      </Stepper>
    </>
  );
  const { rerender } = await render(view(true));
  const ran: string[] = [];
  const note = ({ propertyName }: TransitionEvent) => void ran.push(propertyName);
  document.addEventListener("transitionrun", note);
  onTestFinished(() => document.removeEventListener("transitionrun", note));
  await userEvent.click(page.getByRole("button", { name: "Close" }));
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  await userEvent.click(page.getByRole("button", { name: "Tide" }));
  await expect.element(page.getByText("Calm")).toBeVisible();
  await userEvent.click(page.getByRole("switch", { name: "Alerts" }));
  await userEvent.click(page.getByRole("button", { name: "Open" }));
  await expect.element(page.getByRole("dialog")).toBeVisible();
  const marks = () => document.querySelectorAll("[class*='mantine-Loader-root'], .mantine-Stepper-stepCompletedIcon");
  for (const busy of [false, true]) {
    await rerender(view(busy));
    await expect.poll(() => marks().length).toBe(busy ? 3 : 0);
  }
  expect(ran).toEqual([]);
});
