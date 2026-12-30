import { useState, type ReactNode } from "react";
import { expect, test } from "vitest";
import { page } from "vitest/browser";

import { HoverCard, Tooltip, type HoverCardProps } from "../src/index.js";
import { render } from "./render.js";

const shown = () => Array.from(document.querySelectorAll("[role=tooltip],[data-card]"), (node) => node.textContent);
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
const button = (name: string) => page.getByRole("button", { name }).element();
// Synthetic events, because a real pointer cannot keep to a time on a busy machine. Mantine listens on the element and
// React at its root.
function move(from: Element, to: Element) {
  from.dispatchEvent(new MouseEvent("mouseout", { bubbles: true, relatedTarget: to, clientX: 900, clientY: 700 }));
  from.dispatchEvent(new MouseEvent("mouseleave", { relatedTarget: to, clientX: 900, clientY: 700 }));
  to.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }));
  to.dispatchEvent(new MouseEvent("mouseover", { bubbles: true, relatedTarget: from }));
  to.dispatchEvent(new MouseEvent("mouseenter", { relatedTarget: from }));
}

function Card(props: Partial<HoverCardProps>) {
  return (
    <HoverCard {...props}>
      <HoverCard.Target>
        <button>North Jetty</button>
      </HoverCard.Target>
      <HoverCard.Dropdown>
        <span data-card>Sampled twice a day.</span>
      </HoverCard.Dropdown>
    </HoverCard>
  );
}
function ControlledCard({ openDelay }: { openDelay?: number }) {
  const [opened, set] = useState(false);
  return <Card opened={opened} onOpenedChange={set} {...(openDelay === undefined ? {} : { openDelay })} />;
}
function Hint({ openDelay }: { openDelay?: number }) {
  return (
    <Tooltip label="Sampled twice a day." {...(openDelay === undefined ? {} : { openDelay })}>
      <button>North Jetty</button>
    </Tooltip>
  );
}
function ControlledHint({ openDelay }: { openDelay?: number }) {
  const [opened, set] = useState(false);
  return (
    <Tooltip
      label="Sampled twice a day."
      opened={opened}
      onOpenedChange={set}
      {...(openDelay === undefined ? {} : { openDelay })}
    >
      <button>North Jetty</button>
    </Tooltip>
  );
}
const kinds: Record<string, (props: { openDelay?: number }) => ReactNode> = {
  "hover card": Card,
  "controlled hover card": ControlledCard,
  tooltip: Hint,
  "controlled tooltip": ControlledHint,
};
for (const [name, Kind] of Object.entries(kinds)) {
  test(`a passing pointer does not open a ${name}, a resting one does`, async () => {
    await render(<Kind />);
    let seen = false;
    const watch = new MutationObserver(() => (seen ||= shown().length > 0));
    watch.observe(document.body, { childList: true, subtree: true });
    move(document.body, button("North Jetty"));
    await pause(100);
    move(button("North Jetty"), document.body);
    await pause(500);
    watch.disconnect();
    expect(seen).toBe(false);
    move(document.body, button("North Jetty"));
    await expect.poll(shown).toEqual(["Sampled twice a day."]);
  });
  test(`keyboard focus opens a ${name} at once`, async () => {
    await render(<Kind openDelay={60_000} />);
    const target = button("North Jetty") as HTMLElement;
    target.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
    target.focus();
    await expect.poll(shown).toEqual(["Sampled twice a day."]);
  });
  test(`a ${name} can open without a pause`, async () => {
    await render(<Kind openDelay={0} />);
    move(document.body, button("North Jetty"));
    await pause(100);
    expect(shown()).toEqual(["Sampled twice a day."]);
  });
}

const groups: Record<string, ReactNode> = {
  tooltips: (
    <Tooltip.Group openDelay={1500}>
      <Tooltip label="Metres above sea level">
        <button>Elevation</button>
      </Tooltip>
      <Tooltip label="Below the surface">
        <button>Depth</button>
      </Tooltip>
    </Tooltip.Group>
  ),
  "hover cards": (
    <HoverCard.Group openDelay={1500}>
      {[
        ["Elevation", "Metres above sea level"],
        ["Depth", "Below the surface"],
      ].map(([name, text]) => (
        <HoverCard key={name}>
          <HoverCard.Target>
            <button>{name}</button>
          </HoverCard.Target>
          <HoverCard.Dropdown>
            <span data-card>{text}</span>
          </HoverCard.Dropdown>
        </HoverCard>
      ))}
    </HoverCard.Group>
  ),
};
for (const [name, ui] of Object.entries(groups))
  test(`grouped ${name} wait once and then follow the pointer`, async () => {
    await render(ui);
    move(document.body, button("Elevation"));
    await expect.poll(shown, { timeout: 4000 }).toEqual(["Metres above sea level"]);
    move(button("Elevation"), document.body);
    await pause(30);
    move(document.body, button("Depth"));
    await pause(400);
    expect(shown()).toEqual(["Below the surface"]);
  });
