import { expect, test } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import { ConfirmDialog } from "../src/feedback/index.js";
import { ActionIcon, Alert, Badge, Button, Menu, StatusIndicator } from "../src/index.js";
import {
  all,
  blend,
  expectReadableLabels,
  expectReadableMenu,
  failures,
  measure,
  one,
  paint,
  pairs,
  parkPointer,
  schemes,
  token,
  tones,
} from "./contrast.js";
import { instant, render } from "./render.js";

for (const appearance of schemes) {
  test(`${appearance} tones keep readable labels on actions, badges and alerts`, () =>
    expectReadableLabels(tones, appearance));

  test(`${appearance} tones keep readable menu items`, () => expectReadableMenu(tones, appearance));

  test(`${appearance} tones use their own roles and show them on hover`, async () => {
    await parkPointer();
    await render(
      <>
        {tones.map((tone) => (
          <div key={tone}>
            <Button color={tone} data-testid={`${tone}-filled`}>
              Remove
            </Button>
            <Button color={tone} variant="light" data-testid={`${tone}-light`}>
              Remove
            </Button>
            <Button color={tone} variant="outline" data-testid={`${tone}-outline`}>
              Remove
            </Button>
            <Button color={tone} variant="subtle" data-testid={`${tone}-subtle`}>
              Remove
            </Button>
          </div>
        ))}
      </>,
      { appearance },
    );
    for (const tone of tones) {
      const [solid, light, outline] = ["filled", "light", "outline"].map((v) => getComputedStyle(one(`${tone}-${v}`)));
      const role = (part = "") => token(`--aq-${tone}${part}`);
      expect([solid!.backgroundColor, solid!.color]).toEqual([role(), role("-bg")]);
      expect([light!.backgroundColor, light!.color]).toEqual([role("-bg"), role()]);
      expect([outline!.borderTopColor, outline!.color]).toEqual([role("-border"), role()]);
      // Only Badge and Alert outline their light fill.
      expect(blend("#ffffff", light!.borderTopColor)).toEqual([255, 255, 255]);
    }
    const hovered = {
      filled: "color-mix(in srgb, var(--aq-danger) 88%, var(--aq-text))",
      light: "color-mix(in srgb, var(--aq-danger-bg) 92%, var(--aq-danger))",
      outline: "var(--aq-danger-bg)",
      subtle: "var(--aq-danger-bg)",
    };
    for (const [variant, fill] of Object.entries(hovered)) {
      const button = one(`danger-${variant}`);
      const rest = getComputedStyle(button).backgroundColor;
      await userEvent.hover(button);
      await expect.poll(() => getComputedStyle(button).backgroundColor).toBe(paint(fill));
      expect(paint(fill)).not.toBe(rest);
      expect(getComputedStyle(button).color).toBe(token(variant === "filled" ? "--aq-danger-bg" : "--aq-danger"));
      expect(measure(button).rest).toBeGreaterThanOrEqual(4.5);
    }
  });

  test(`${appearance} disabled actions drop their tone and stay legible`, async () => {
    await parkPointer();
    await render(
      pairs(tones).map(({ name, ...props }) => (
        <div key={name}>
          <Button {...props} disabled className="off" data-case={`Button ${name}`}>
            Remove
          </Button>
          <ActionIcon {...props} disabled className="off" data-case={`ActionIcon ${name}`} aria-label="Remove">
            x
          </ActionIcon>
        </div>
      )),
      { appearance },
    );
    expect(failures(".off", undefined, 3)).toEqual([]);
    expect(new Set(all(".off").map((item) => getComputedStyle(item).color))).toEqual(
      new Set([token("--aq-text-disabled")]),
    );
  });

  test(`${appearance} badges and alerts edge their tone and badges color their dot`, async () => {
    await render(
      tones.map((tone) => (
        <div key={tone}>
          <Badge color={tone} variant="light" data-testid={`${tone}-badge`}>
            Late
          </Badge>
          <Badge color={tone} variant="dot" data-testid={`${tone}-dot`}>
            Late
          </Badge>
          <Alert color={tone} title="Late" data-testid={`${tone}-alert`} />
        </div>
      )),
      { appearance },
    );
    for (const tone of tones) {
      const edge = token(`--aq-${tone}-border`);
      expect(getComputedStyle(one(`${tone}-badge`)).borderTopColor).toBe(edge);
      expect(getComputedStyle(one(`${tone}-alert`)).borderTopColor).toBe(edge);
      expect(getComputedStyle(one(`${tone}-dot`), "::before").backgroundColor).toBe(token(`--aq-${tone}`));
    }
  });

  test(`${appearance} danger looks the same on a button, a menu item and a confirmation`, async () => {
    await parkPointer();
    await render(
      <>
        <Button color="danger" variant="light" data-testid="button">
          Delete
        </Button>
        <Menu defaultOpened {...instant}>
          <Menu.Target>
            <button type="button">Actions</button>
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Item color="danger" data-testid="item">
              Delete
            </Menu.Item>
          </Menu.Dropdown>
        </Menu>
        <ConfirmDialog defaultOpened tone="danger" title="Delete the log?" confirmLabel="Confirm" onConfirm={() => {}}>
          This cannot be undone.
        </ConfirmDialog>
      </>,
      { appearance },
    );
    const confirm = page.getByRole("button", { name: "Confirm" });
    await expect.element(confirm).toBeVisible();
    await expect.poll(() => one("item")).not.toBeNull();
    const look = (element: Element) => {
      const { color, backgroundColor, borderTopColor } = getComputedStyle(element);
      return { color, backgroundColor, borderTopColor };
    };
    expect(look(confirm.element())).toEqual(look(one("button")));
    expect(getComputedStyle(one("item")).color).toBe(token("--aq-danger"));
    expect(look(one("button")).color).toBe(token("--aq-danger"));
  });
}

test("a confirmation keeps its filled button when an app changes the default variant", async () => {
  await render(
    <ConfirmDialog defaultOpened title="Send the log?" confirmLabel="Confirm" onConfirm={() => {}}>
      Twelve readers will get it.
    </ConfirmDialog>,
    { extendTheme: { components: { Button: { defaultProps: { variant: "default" } } } } },
  );
  const confirm = page.getByRole("button", { name: "Confirm" });
  await expect.element(confirm).toBeVisible();
  await expect.element(confirm).toHaveAttribute("data-variant", "filled");
});

test("an alert without a color is information under every accent", async () => {
  const alert = <Alert title="Two rows need attention" data-testid="alert" />;
  const { rerender } = await render(alert, { appearance: "light", accent: "aqua" });
  for (const accent of ["aqua", "rose", "jade"] as const) {
    await rerender(alert, { appearance: "light", accent });
    const { color, backgroundColor } = getComputedStyle(one("alert"));
    expect({ color, backgroundColor }).toEqual({ color: token("--aq-info"), backgroundColor: token("--aq-info-bg") });
  }
});

test("an alert shows the icon of its tone unless it gets its own icon", async () => {
  await render(
    <>
      {tones.map((tone) => (
        <div key={tone}>
          <StatusIndicator tone={tone} data-testid={`${tone}-status`}>
            Late
          </StatusIndicator>
          <Alert color={tone} title="Late" data-testid={`${tone}-alert`} />
        </div>
      ))}
      <Alert title="Late" data-testid="default" />
      <Alert title="Late" icon={<i>!</i>} data-testid="custom" />
      <Alert title="Late" icon={null} data-testid="none" />
    </>,
  );
  const mark = (id: string) => one(id).querySelector("svg path")?.getAttribute("d");
  for (const tone of tones) {
    expect(mark(`${tone}-alert`)).toBeTruthy();
    expect(mark(`${tone}-alert`)).toBe(mark(`${tone}-status`));
  }
  // Without color, only the drawing tells the tones apart.
  expect(new Set(tones.map((tone) => mark(`${tone}-alert`))).size).toBe(tones.length);
  expect(mark("default")).toBe(mark("info-status"));
  expect(one("custom").querySelector("i")).toHaveTextContent("!");
  for (const id of ["custom", "none"]) expect(mark(id)).toBeUndefined();
});

test("an alert follows a default color and icon set in the theme", async () => {
  const mark = <i>!</i>;
  await render(
    <>
      <Alert title="Late" data-testid="themed" />
      <StatusIndicator tone="warning">Late</StatusIndicator>
    </>,
    { extendTheme: { components: { Alert: { defaultProps: { color: "warning" } } } } },
  );
  const path = one("themed").querySelector("path")?.getAttribute("d");
  expect(path).toBeTruthy();
  expect(path).toBe(document.querySelector(".aq-status path")!.getAttribute("d"));
  expect(getComputedStyle(one("themed")).color).toBe(token("--aq-warning"));
  await render(<Alert title="Late" data-testid="icon" />, {
    extendTheme: { components: { Alert: { defaultProps: { icon: mark } } } },
  });
  expect(one("icon").querySelector("i")).toHaveTextContent("!");
});

test("toned alerts, badges and buttons pass an accessibility check", async () => {
  await render(
    <main>
      {tones.map((tone) => (
        <section key={tone}>
          <Alert color={tone} title="Two rows need attention" withCloseButton>
            Rows 3 and 5 have no date.
          </Alert>
          <Badge color={tone} variant="light">
            Late
          </Badge>
          <Button color={tone}>Remove</Button>
        </section>
      ))}
    </main>,
    { appearance: "light" },
  );
  expect(await commands.audit()).toEqual([]);
});
