import { MantineThemeProvider } from "@mantine/core";
import { useRef, useState, type ReactNode } from "react";
import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { HoverCard, Modal, Tooltip, type HoverCardProps, type TooltipProps } from "../src/index.js";
import { render } from "./render.js";

// Real pointer moves are slow in Firefox on a busy machine.
vi.setConfig({ testTimeout: 20000 });
const button = (name: string) => page.getByRole("button", { name });
const hints = () => Array.from(document.querySelectorAll("[role=tooltip],[data-testid=card]"));
const dialogs = () => Array.from(document.querySelectorAll("[aria-modal=true]")).filter((el) => el.checkVisibility());
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
/** Focus the way Tab does. Tab itself skips buttons in WebKit on macOS. */
async function reach(name: string) {
  await userEvent.keyboard("{Shift}");
  (button(name).element() as HTMLElement).focus();
}

interface Extra {
  log?: (opened: boolean) => void;
  tip?: Partial<Pick<TooltipProps, "disabled" | "interactive" | "closeDelay">>;
}
const label = "Above sea level";
function Controlled({ log, tip }: Extra) {
  const [opened, setOpened] = useState(false);
  const change = (next: boolean) => {
    log?.(next);
    setOpened(next);
  };
  return (
    <Tooltip label={label} opened={opened} onOpenedChange={change} {...tip}>
      <button>Elevation</button>
    </Tooltip>
  );
}
function Target({ log, tip }: Extra) {
  const target = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={target}>Elevation</button>
      <Tooltip label={label} target={target} {...(log ? { onOpenedChange: log } : {})} {...tip} />
    </>
  );
}
const Wrapped = ({ log, tip }: Extra) => (
  <Tooltip label={label} {...(log ? { onOpenedChange: log } : {})} {...tip}>
    <button>Elevation</button>
  </Tooltip>
);
const tooltips: Record<string, (props: Extra) => ReactNode> = {
  plain: ({ tip = {} }) => <Wrapped tip={tip} />,
  observed: ({ log = () => {}, tip = {} }) => <Wrapped log={log} tip={tip} />,
  controlled: Controlled,
  target: ({ tip = {} }) => <Target tip={tip} />,
  "observed target": ({ log = () => {}, tip = {} }) => <Target log={log} tip={tip} />,
};
// Below the trigger, because an interactive tooltip covers what is above it.
const elsewhere = (
  <p style={{ marginTop: 120 }}>
    <button>Elsewhere</button>
  </p>
);

for (const [name, Kind] of Object.entries(tooltips)) {
  test(`the pointer can rest on a ${name} tooltip`, async () => {
    await render(
      <>
        <Kind tip={{ closeDelay: 40 }} />
        {elsewhere}
      </>,
    );
    await userEvent.hover(button("Elevation"));
    await expect.poll(hints).toHaveLength(1);
    const left = vi.fn();
    hints()[0]!.addEventListener("mouseleave", left);
    await userEvent.hover(page.getByRole("tooltip"));
    await pause(200);
    // The second number tells a pointer that went elsewhere from a tooltip that closed under it.
    expect([hints().length, left.mock.calls.length]).toEqual([1, 0]);
    await userEvent.hover(button("Elsewhere"));
    await expect.poll(hints).toHaveLength(0);
  });
  test(`a ${name} tooltip that is not interactive lets the pointer through`, async () => {
    await render(<Kind tip={{ interactive: false }} />);
    await userEvent.hover(button("Elevation"));
    await expect.poll(hints).toHaveLength(1);
    expect(getComputedStyle(hints()[0]!).pointerEvents).toBe("none");
  });
  for (const how of name === "target" ? ["focus", "hover", "focus and hover"] : ["focus", "hover"])
    test(`the first Escape in a dialog closes only a ${name} tooltip opened by ${how}`, async () => {
      await render(
        <Modal title="Edit station" defaultOpened>
          <Kind />
          {elsewhere}
        </Modal>,
      );
      await expect.element(button("Elevation")).toBeVisible();
      await userEvent.hover(button("Elsewhere"));
      if (how.includes("hover")) await userEvent.hover(button("Elevation"));
      if (how.includes("focus")) await reach("Elevation");
      await expect.poll(hints).toHaveLength(1);
      await userEvent.keyboard("{Escape}");
      await expect.poll(hints).toHaveLength(0);
      expect(dialogs()).toHaveLength(1);
      await userEvent.keyboard("{Escape}");
      await expect.poll(dialogs).toHaveLength(0);
    });
}

for (const name of ["plain", "controlled", "target"])
  test(`a ${name} tooltip that scrolled out of view leaves Escape to its dialog`, async () => {
    const Kind = tooltips[name]!;
    await render(
      <Modal title="Edit station" defaultOpened>
        <Kind />
        {elsewhere}
        <div style={{ height: 3000 }} />
      </Modal>,
    );
    await expect.element(button("Elevation")).toBeVisible();
    await userEvent.hover(button("Elsewhere"));
    await reach("Elevation");
    await expect.poll(hints).toHaveLength(1);
    document.querySelector("[role=dialog]")!.scrollTop = 2000;
    await expect.poll(() => hints().filter((hint) => hint.checkVisibility())).toHaveLength(0);
    await userEvent.keyboard("{Escape}");
    await expect.poll(dialogs).toHaveLength(0);
  });

test("a field that keeps its key presses cannot leave a tooltip in front of its dialog", async () => {
  await render(
    <Modal title="Edit station" defaultOpened>
      {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- Stands for a widget with its own keys. */}
      <div onKeyDown={(event) => event.stopPropagation()}>
        <Wrapped />
      </div>
      {elsewhere}
    </Modal>,
  );
  await expect.element(button("Elevation")).toBeVisible();
  // The pointer still rests where an earlier test left it.
  await userEvent.hover(button("Elsewhere"));
  await reach("Elevation");
  await expect.poll(hints).toHaveLength(1);
  await userEvent.keyboard("{Escape}");
  await expect.poll(hints).toHaveLength(0);
  await userEvent.keyboard("{Escape}");
  await expect.poll(dialogs).toHaveLength(0);
});
test("a tooltip pinned open leaves Escape to its dialog", async () => {
  await render(
    <Modal title="Edit station" defaultOpened>
      <Tooltip label={label} opened>
        <button>Elevation</button>
      </Tooltip>
    </Modal>,
  );
  await expect.poll(hints).toHaveLength(1);
  await userEvent.keyboard("{Escape}");
  await expect.poll(dialogs).toHaveLength(0);
});

function Card({ log, card }: { log?: (opened: boolean) => void; card?: Partial<HoverCardProps> }) {
  return (
    <HoverCard {...(log ? { onOpenedChange: log } : {})} {...card}>
      <HoverCard.Target>
        <button>Elevation</button>
      </HoverCard.Target>
      <HoverCard.Dropdown>
        <span data-testid="card">{label}</span>
      </HoverCard.Dropdown>
    </HoverCard>
  );
}
function ControlledCard({ log, tip }: Extra) {
  const [opened, setOpened] = useState(false);
  return (
    <Card
      card={{ opened, ...tip }}
      log={(next) => {
        log?.(next);
        setOpened(next);
      }}
    />
  );
}
const reporting: Record<string, (props: Extra) => ReactNode> = {
  "observed tooltip": tooltips.observed!,
  "controlled tooltip": Controlled,
  "observed target tooltip": tooltips["observed target"]!,
  "observed card": ({ log = () => {}, tip }) => <Card log={log} card={tip ?? {}} />,
  "controlled card": ControlledCard,
};
for (const [name, Kind] of Object.entries(reporting)) {
  test(`an ${name} reports each change once`, async () => {
    const log: boolean[] = [];
    await render(
      <>
        <Kind log={(next) => log.push(next)} />
        {elsewhere}
      </>,
    );
    await userEvent.hover(button("Elevation"));
    await expect.poll(hints).toHaveLength(1);
    await userEvent.hover(button("Elsewhere"));
    await expect.poll(hints).toHaveLength(0);
    expect(log).toEqual([true, false]);
    await reach("Elevation");
    await expect.poll(hints).toHaveLength(1);
    await userEvent.keyboard("{Escape}");
    await expect.poll(hints).toHaveLength(0);
    expect(log).toEqual([true, false, true, false]);
  });
  test(`an ${name} that was disabled while open stays closed`, async () => {
    const log: boolean[] = [];
    const show = (disabled: boolean) => (
      <>
        <Kind log={(next) => log.push(next)} tip={{ disabled }} />
        {elsewhere}
      </>
    );
    const { rerender } = await render(show(false));
    await userEvent.hover(button("Elevation"));
    await expect.poll(hints).toHaveLength(1);
    await rerender(show(true));
    await expect.poll(hints).toHaveLength(0);
    expect(log).toEqual([true, false]);
    await userEvent.hover(button("Elsewhere"));
    await userEvent.hover(button("Elevation"));
    await userEvent.hover(button("Elsewhere"));
    await pause(200);
    await rerender(show(false));
    await pause(200);
    expect(hints()).toHaveLength(0);
    expect(log).toEqual([true, false]);
  });
}

test("a tooltip that starts open reports only its closing", async () => {
  const log = vi.fn();
  await render(
    <Tooltip label={label} defaultOpened onOpenedChange={log}>
      <button>Elevation</button>
    </Tooltip>,
  );
  await expect.poll(hints).toHaveLength(1);
  expect(log).not.toHaveBeenCalled();
  await userEvent.keyboard("{Escape}");
  await expect.poll(hints).toHaveLength(0);
  expect(log.mock.calls).toEqual([[false]]);
});
test("a brief visit never reports a closing without its opening", async () => {
  const log: boolean[] = [];
  await render(
    <MantineThemeProvider theme={{ respectReducedMotion: false }}>
      <Tooltip label={label} closeDelay={0} openDelay={0} interactive={false} onOpenedChange={(next) => log.push(next)}>
        <button>Elevation</button>
      </Tooltip>
    </MantineThemeProvider>,
  );
  const target = button("Elevation").element();
  target.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }));
  target.dispatchEvent(new MouseEvent("mouseenter"));
  await new Promise(requestAnimationFrame);
  target.dispatchEvent(new MouseEvent("mouseleave", { clientX: 900, clientY: 700 }));
  await expect.poll(hints).toHaveLength(0);
  await pause(200);
  expect([[], [true, false]]).toContainEqual(log);
});

test("a card without a callback can be pinned open", async () => {
  const show = (opened: boolean) => (
    <Modal title="Edit station" defaultOpened>
      <Card card={{ opened }} />
    </Modal>
  );
  const { rerender } = await render(show(true));
  await expect.poll(hints).toHaveLength(1);
  await rerender(show(false));
  await expect.poll(hints).toHaveLength(0);
  await rerender(show(true));
  await expect.poll(hints).toHaveLength(1);
  await userEvent.keyboard("{Escape}");
  await expect.poll(dialogs).toHaveLength(0);
});
test("a card that starts open still follows the pointer", async () => {
  await render(
    <>
      <Card card={{ defaultOpened: true }} />
      {elsewhere}
    </>,
  );
  await expect.poll(hints).toHaveLength(1);
  await userEvent.hover(button("Elevation"));
  await userEvent.hover(button("Elsewhere"));
  await expect.poll(hints).toHaveLength(0);
});
