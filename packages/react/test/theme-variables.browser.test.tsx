import { neutrals } from "@aquarelle-ui/tokens";
import { expect, onTestFinished, test } from "vitest";
import { userEvent } from "vitest/browser";

import {
  Badge,
  Button,
  CloseButton,
  Divider,
  Drawer,
  Group,
  Menu,
  Modal,
  Paper,
  SegmentedControl,
  Switch,
  TextInput,
  Timeline,
} from "../src/index.js";
import { instant, render } from "./render.js";

const root = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

test("the provider's radius sets the corners shared by controls and panels", async () => {
  const { rerender } = await render(null);
  expect([root("--aq-radius-control"), root("--aq-radius-panel")]).toEqual(["0.5rem", "0.75rem"]);
  await rerender(null, { radius: "xs" });
  expect([root("--aq-radius-control"), root("--aq-radius-panel")]).toEqual(["0.25rem", "0.375rem"]);
});

/** Read a token as the browser paints it. */
function paint(name: string, property: "color" | "box-shadow" = "color") {
  const probe = document.body.appendChild(document.createElement("i"));
  probe.style.setProperty(property, `var(${name})`);
  const value = getComputedStyle(probe).getPropertyValue(property);
  probe.remove();
  return value;
}
const styleOf = (id: string) => getComputedStyle(document.querySelector(`[data-testid="${id}"]`)!);

for (const preference of ["light", "dark"] as const) {
  test(`${preference} lines and neutral fills use the palette and follow its overrides`, async () => {
    const page = (
      <>
        <Paper withBorder data-testid="paper">
          Gauge 12
        </Paper>
        <Divider data-testid="divider" />
        <Badge color="neutral" variant="light" data-testid="badge">
          Draft
        </Badge>
      </>
    );
    const { rerender } = await render(page, { appearance: preference });
    expect(styleOf("paper").borderTopColor).toBe(paint("--aq-border"));
    expect(styleOf("divider").borderTopColor).toBe(paint("--aq-border"));
    expect(styleOf("badge").backgroundColor).toBe(paint("--aq-neutral-bg"));
    expect(styleOf("badge").color).toBe(paint("--aq-neutral"));
    await rerender(page, { appearance: preference, colors: { [preference]: { border: "#8a8f99" } } });
    expect(styleOf("paper").borderTopColor).toBe("rgb(138, 143, 153)");
  });
}

test("a stronger line color does not fill the hovered menu item", async () => {
  await render(
    <Menu defaultOpened {...instant}>
      <Menu.Target>
        <button type="button">Actions</button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item data-testid="item">Archive</Menu.Item>
      </Menu.Dropdown>
    </Menu>,
    { appearance: "dark", colors: { dark: { border: "#8a8f99" } } },
  );
  await expect.poll(() => document.querySelector('[data-testid="item"]')).not.toBeNull();
  await userEvent.hover(document.querySelector('[data-testid="item"]')!);
  await expect.poll(() => styleOf("item").backgroundColor).toBe(paint("--aq-surface-hover"));
});

for (const preference of ["light", "dark"] as const) {
  test(`${preference} finished timeline steps show the page inside their ring`, async () => {
    await render(
      <Timeline active={0} classNames={{ itemBullet: "bullet" }}>
        <Timeline.Item title="Collected" />
        <Timeline.Item title="Reviewed" bullet="2" />
      </Timeline>,
      { appearance: preference },
    );
    expect(getComputedStyle(document.querySelector(".bullet[data-active]")!).backgroundColor).toBe(paint("--aq-bg"));
  });

  test(`${preference} white and black come from the palette`, async () => {
    await render(null, { appearance: preference });
    expect(root("--mantine-color-white")).toBe(neutrals.white);
    expect(root("--mantine-color-black")).toBe(neutrals.black);
    expect(root("--mantine-color-bright")).toBe(root("--aq-text"));
  });
}

test("light overrides of the raised surface and text reach white and black", async () => {
  await render(null, { appearance: "light", colors: { light: { "surface-raised": "#ffffff", text: "#123456" } } });
  const values = ["white", "black", "bright"].map((name) => root(`--mantine-color-${name}`));
  expect(values).toEqual(["#ffffff", "#123456", "#123456"]);
});

for (const preference of ["light", "dark"] as const) {
  test(`${preference} disabled switches keep a visible thumb`, async () => {
    await render(<Switch label="Notify reviewers" disabled classNames={{ thumb: "thumb", track: "track" }} />, {
      appearance: preference,
    });
    expect(getComputedStyle(document.querySelector(".thumb")!).backgroundColor).toBe(paint("--aq-text-disabled"));
    expect(getComputedStyle(document.querySelector(".track")!).backgroundColor).toBe(paint("--aq-surface"));
  });
}

test("a close button on a raised dark panel shows its hover fill", async () => {
  await render(<CloseButton data-testid="close" />, { appearance: "dark" });
  await userEvent.hover(document.querySelector('[data-testid="close"]')!);
  await expect.poll(() => styleOf("close").backgroundColor).toBe(paint("--aq-surface-hover"));
});

for (const preference of ["light", "dark"] as const) {
  test(`${preference} dialogs, panels and segments cast the shared shadows`, async () => {
    const shown = { opened: true, onClose: () => {}, keepMounted: true, ...instant };
    await render(
      <>
        <Modal {...shown} title="Review" classNames={{ content: "modal" }} />
        <Drawer {...shown} title="Filters" classNames={{ content: "drawer" }} />
        <Paper shadow="sm" className="paper" />
        <SegmentedControl aria-label="View" data={["Map", "List"]} classNames={{ indicator: "mark" }} />
      </>,
      { appearance: preference },
    );
    const shadow = (name: string) => getComputedStyle(document.querySelector(name)!).boxShadow;
    expect(paint("--aq-shadow-lg", "box-shadow")).toContain("44px");
    expect(shadow(".modal")).toBe(paint("--aq-shadow-lg", "box-shadow"));
    expect(shadow(".drawer")).toBe(paint("--aq-shadow-lg", "box-shadow"));
    expect(shadow(".paper")).toBe(paint("--aq-shadow-sm", "box-shadow"));
    // Mantine marks the dark selection by its fill alone.
    if (preference === "light") await expect.poll(() => shadow(".mark")).toBe(paint("--aq-shadow-sm", "box-shadow"));
  });
}

test("an ordinary stylesheet can change control heights on the root", async () => {
  await render(
    <Group data-testid="row">
      <Button size="sm">Save</Button>
      <TextInput size="sm" aria-label="Station" />
    </Group>,
  );
  const heights = () => ["button", "input"].map((name) => document.querySelector(name)!.getBoundingClientRect().height);
  expect(heights()).toEqual([36, 36]);
  const sheet = document.head.appendChild(document.createElement("style"));
  onTestFinished(() => sheet.remove());
  sheet.textContent = "@media (min-width: 1px) { :root { --aq-control-sm: 2.75rem } }";
  // The provider's own style element comes later in some apps, so the order must not matter.
  document.head.prepend(sheet);
  expect(heights()).toEqual([44, 44]);
  // Only Mantine's stylesheet lays out a Group.
  expect(styleOf("row").display).toBe("flex");
});
