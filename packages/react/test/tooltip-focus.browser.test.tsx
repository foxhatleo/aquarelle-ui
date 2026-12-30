import { MantineThemeProvider } from "@mantine/core";
import { useRef, useState } from "react";
import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { Tooltip, type TooltipProps } from "../src/index.js";
import { render } from "./render.js";

const hints = () => Array.from(document.querySelectorAll("[role=tooltip]"), (node) => node.textContent);
const button = (name: string) => page.getByRole("button", { name }).element() as HTMLElement;
/** Focus the way Tab does. Tab itself skips buttons in WebKit on macOS. */
async function reach(name: string) {
  await userEvent.keyboard("{Shift}");
  button(name).focus();
}

type Extra = Pick<TooltipProps, "events" | "closeDelay" | "interactive">;
function Wrapped(props: Extra) {
  return (
    <Tooltip label="Above sea level" {...props}>
      <button>Elevation</button>
    </Tooltip>
  );
}
function Observed(props: Extra) {
  return (
    <Tooltip label="Above sea level" onOpenedChange={() => {}} {...props}>
      <button>Elevation</button>
    </Tooltip>
  );
}
function Controlled(props: Extra) {
  const [opened, setOpened] = useState(false);
  return (
    <Tooltip label="Above sea level" opened={opened} onOpenedChange={setOpened} {...props}>
      <button>Elevation</button>
    </Tooltip>
  );
}
function Target({ observed = false, ...props }: Extra & { observed?: boolean }) {
  const target = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={target}>Elevation</button>
      <Tooltip label="Above sea level" target={target} {...(observed ? { onOpenedChange: () => {} } : {})} {...props} />
    </>
  );
}
const kinds = {
  plain: Wrapped,
  observed: Observed,
  controlled: Controlled,
  target: Target,
  "observed target": (props: Extra) => <Target observed {...props} />,
};
for (const [name, Kind] of Object.entries(kinds)) {
  test(`a ${name} tooltip opens on keyboard focus and closes with Escape or on leaving`, async () => {
    await render(
      <>
        <Kind />
        <button>Next</button>
      </>,
    );
    await reach("Elevation");
    await expect.poll(hints).toEqual(["Above sea level"]);
    await reach("Next");
    await expect.poll(hints).toEqual([]);
    await reach("Elevation");
    await expect.poll(hints).toEqual(["Above sea level"]);
    await userEvent.keyboard("{Escape}");
    await expect.poll(hints).toEqual([]);
  });
  test(`a ${name} tooltip can turn keyboard focus off and still opens on hover`, async () => {
    await render(<Kind events={{ hover: true, focus: false, touch: false }} />);
    await reach("Elevation");
    await userEvent.hover(page.getByRole("button", { name: "Elevation" }));
    await expect.poll(hints).toEqual(["Above sea level"]);
    await userEvent.unhover(page.getByRole("button", { name: "Elevation" }));
    await expect.poll(hints).toEqual([]);
    expect(document.activeElement).toBe(button("Elevation"));
  });
}

test("grouped tooltips open on keyboard focus", async () => {
  await render(
    <Tooltip.Group>
      <Wrapped />
      <Tooltip label="Below the surface">
        <button>Depth</button>
      </Tooltip>
    </Tooltip.Group>,
  );
  await reach("Elevation");
  await expect.poll(hints).toEqual(["Above sea level"]);
  await reach("Depth");
  await expect.poll(hints).toEqual(["Below the surface"]);
});

test("a click does not open the tooltip of a separate target", async () => {
  const click = vi.fn();
  await render(<Target events={{ hover: false, focus: true, touch: false }} />);
  button("Elevation").addEventListener("click", click);
  await userEvent.click(page.getByRole("button", { name: "Elevation" }));
  expect(click).toHaveBeenCalledTimes(1);
  expect(hints()).toEqual([]);
});

test("the theme decides the default for observed tooltips too", async () => {
  // The pointer may still rest where an earlier test left it.
  const defaultProps = { events: { hover: false, focus: false, touch: false } };
  await render(
    <MantineThemeProvider theme={{ components: { Tooltip: { defaultProps } } }}>
      <Observed />
    </MantineThemeProvider>,
  );
  await reach("Elevation");
  await userEvent.keyboard("{Shift}");
  expect(hints()).toEqual([]);
});
