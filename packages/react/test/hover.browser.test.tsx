import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import {
  Accordion,
  Button,
  Checkbox,
  Chip,
  CloseButton,
  Fieldset,
  Menu,
  NavLink,
  NumberInput,
  Pagination,
  Paper,
  Select,
  Tabs,
} from "../src/index.js";
import { all, one, parkPointer, schemes, token } from "./contrast.js";
import { instant, render, still } from "./render.js";

/** These tests move the pointer many times, which takes seconds on a busy machine. */
const slow = { timeout: 20000 };
const fill = (element: Element) => getComputedStyle(element).backgroundColor;
const hover = (element: Element) => userEvent.hover(element, { force: true });
/** The fill under the pointer, once it has settled. Reduced motion leaves no transition to wait for. */
async function hovered(element: Element) {
  await hover(element);
  expect(element.matches(":hover")).toBe(true);
  return fill(element);
}
const target = (name: string) => document.querySelector(`[data-case="${name}"]`)!;
/** The fill that Mantine's variable names, resolved on the item because that is where it is set. */
function hoverOf(item: Element) {
  const probe = item.appendChild(document.createElement("i"));
  probe.style.background = "var(--menu-item-hover)";
  const value = fill(probe);
  probe.remove();
  return value;
}
const named = (selector: string, text: string) => all(selector).find((element) => element.textContent === text)!;

for (const appearance of schemes) {
  test(`${appearance} navigation, rows and choices share one hover fill`, slow, async () => {
    await parkPointer();
    await render(
      // Firefox reports the parked pointer over an element in the first row.
      <Paper bg="surface-raised" mt={60}>
        <NavLink href="#a" label="Harbour" data-case="link" />
        {(["default", "contained", "filled", "separated"] as const).map((variant) => (
          <Accordion key={variant} variant={variant} defaultValue="b" {...still}>
            <Accordion.Item value="a">
              <Accordion.Control data-case={`${variant} accordion`}>Tides</Accordion.Control>
              <Accordion.Panel>Twice a day</Accordion.Panel>
            </Accordion.Item>
          </Accordion>
        ))}
        {(["default", "pills", "outline"] as const).map((variant) => (
          <Tabs key={variant} variant={variant} defaultValue="b">
            <Tabs.List>
              <Tabs.Tab value="a" data-case={`${variant} tab`}>
                Notes
              </Tabs.Tab>
              <Tabs.Tab value="b">Files</Tabs.Tab>
            </Tabs.List>
          </Tabs>
        ))}
        <Pagination
          layout="default"
          total={3}
          getItemProps={(item) => ({ "data-case": item === 2 ? "page" : undefined })}
        />
        <NumberInput aria-label="Depth" defaultValue={2} min={0} max={4} />
        <Chip>Wind</Chip>
        <Chip variant="outline">Rain</Chip>
        <Checkbox.Card data-case="card">Coast</Checkbox.Card>
        <CloseButton data-case="close" />
      </Paper>,
      { appearance },
    );
    const steps = all("button").filter((button) => button.closest("[data-position=right]") && !button.textContent);
    expect(steps).toHaveLength(2);
    const chips = all("label").filter((label) => ["Wind", "Rain"].includes(label.textContent!));
    expect(chips).toHaveLength(2);
    const targets = [...all("[data-case]"), ...steps, ...chips];
    expect(targets).toHaveLength(15);
    const expected = token("--aq-surface-hover");
    for (const control of targets) {
      const name = control.getAttribute("data-case") ?? (control.textContent || "step");
      expect.soft(fill(control), name + " at rest").not.toBe(expected);
      expect.soft(await hovered(control), name).toBe(expected);
    }
  });

  test(`${appearance} accordion rows follow the corners of their item`, async () => {
    await render(
      (["filled", "separated", "default"] as const).map((variant) => (
        <Accordion key={variant} variant={variant}>
          <Accordion.Item value="a" data-case={variant}>
            <Accordion.Control>Tides</Accordion.Control>
          </Accordion.Item>
        </Accordion>
      )),
      { appearance },
    );
    const corners = (element: Element) => getComputedStyle(element).borderRadius;
    const row = (name: string) => corners(target(name).querySelector("button")!);
    for (const name of ["filled", "separated"]) {
      expect.soft(corners(target(name)), name).not.toBe("0px");
      expect.soft(row(name), name).toBe(corners(target(name)));
    }
    expect(row("default")).toBe("0px");
  });

  test(`${appearance} chosen and disabled controls keep their fill under the pointer`, slow, async () => {
    await parkPointer();
    await render(
      <>
        <NavLink href="#a" label="Harbour" active data-case="active link" />
        <NavLink href="#b" label="Jetty" aria-current="page" data-case="current link" />
        <Tabs variant="pills" defaultValue="b">
          <Tabs.List>
            <Tabs.Tab value="b" data-case="active tab">
              Files
            </Tabs.Tab>
            <Tabs.Tab value="c" disabled data-case="disabled tab">
              Maps
            </Tabs.Tab>
          </Tabs.List>
        </Tabs>
        <Accordion variant="separated">
          <Accordion.Item value="a">
            <Accordion.Control disabled data-case="disabled accordion">
              Tides
            </Accordion.Control>
          </Accordion.Item>
        </Accordion>
        <Pagination
          layout="default"
          total={3}
          getItemProps={(item) => ({ "data-case": item === 1 ? "current page" : undefined })}
        />
        <Pagination
          layout="default"
          total={3}
          disabled
          getItemProps={(item) => ({ "data-case": item === 2 ? "off page" : undefined })}
        />
        <NumberInput aria-label="Depth" defaultValue={4} max={4} />
        <Chip checked readOnly>
          Wind
        </Chip>
        <Chip disabled>Rain</Chip>
        <Fieldset disabled>
          <Chip>Snow</Chip>
          <Checkbox.Card data-case="locked card">Coast</Checkbox.Card>
        </Fieldset>
        <Checkbox.Card checked withBorder data-case="chosen card">
          Inland
        </Checkbox.Card>
        <CloseButton disabled data-case="disabled close" />
      </>,
      { appearance },
    );
    const neutral = token("--aq-surface-hover");
    expect(await hovered(target("active link"))).toBe(token("--aq-accent-subtle-hover"));
    expect(await hovered(target("current link"))).toBe(token("--aq-accent-subtle-hover"));
    const steps = all("button").filter((button) => button.closest("[data-position=right]") && !button.textContent);
    expect(steps.map((step) => step.matches(":disabled"))).toEqual([true, false]);
    const chips = all("label").filter((label) => ["Wind", "Rain", "Snow"].includes(label.textContent!));
    expect(chips).toHaveLength(3);
    for (const control of [...all("[data-case]").slice(2), steps[0]!, ...chips]) {
      const name = control.getAttribute("data-case") ?? (control.textContent || "step");
      await parkPointer();
      const rest = fill(control);
      await hover(control);
      // A checked chip has a stronger hover of its own.
      if (name === "Wind") expect.soft(fill(control)).not.toBe(neutral);
      else expect.soft(fill(control), name).toBe(rest);
    }
  });

  test(`${appearance} select options lift from their panel and leave the highlighted one alone`, async () => {
    await parkPointer();
    await render(
      <Select
        aria-label="Tide"
        data={["High", "Low", { value: "Slack", label: "Slack", disabled: true }]}
        defaultDropdownOpened
        selectFirstOptionOnDropdownOpen
      />,
      { appearance },
    );
    await expect.poll(() => all("[role=option]").length).toBe(3);
    const option = (name: string) => named("[role=option]", name);
    expect(await hovered(option("Low"))).toBe(token("--aq-surface-hover"));
    const rest = fill(option("Slack"));
    expect(await hovered(option("Slack"))).toBe(rest);
    option("High").setAttribute("data-combobox-selected", "true");
    expect(await hovered(option("High"))).toBe(token("--aq-accent-subtle"));
  });

  test(`${appearance} menu fills one item at a time and keeps the hover of colored items`, slow, async () => {
    await parkPointer();
    await render(
      <Menu {...instant}>
        <Menu.Target>
          <button type="button">Actions</button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item>Edit notes</Menu.Item>
          <Menu.Item>Archive</Menu.Item>
          <Menu.Item color="danger">Remove</Menu.Item>
          <Menu.Item disabled>Share</Menu.Item>
        </Menu.Dropdown>
      </Menu>,
      { appearance },
    );
    await userEvent.click(page.getByRole("button", { name: "Actions" }));
    const items = () => all("[role=menuitem]");
    const filled = () => items().filter((item) => fill(item) !== "rgba(0, 0, 0, 0)");
    await expect.poll(() => document.activeElement?.textContent).toBe("Edit notes");
    const [first, second, colored, off] = items() as [Element, Element, Element, Element];
    expect(await hovered(second)).toBe(token("--aq-surface-hover"));
    expect(filled()).toEqual([second]);
    expect(document.activeElement).toBe(first);
    expect(await hovered(colored)).toBe(hoverOf(colored));
    expect(fill(colored)).not.toBe(token("--aq-surface-hover"));
    expect(filled()).toEqual([colored]);
    // A disabled item does not take the pointer, so the focused one stays marked.
    await hover(off);
    expect(filled()).toEqual([first]);
    // The keyboard moves on from the focused item and shows its ring.
    await hover(second);
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    expect(document.activeElement).toBe(colored);
    expect(getComputedStyle(colored).outlineStyle).toBe("solid");
    expect(filled()).toEqual([second]);
  });

  test(`${appearance} menu with a search fills the item that Enter runs`, slow, async () => {
    await parkPointer();
    await render(
      <Menu {...instant}>
        <Menu.Target>
          <button type="button">Actions</button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Search aria-label="Search actions" />
          <Menu.Item>Edit notes</Menu.Item>
          <Menu.Item>Archive</Menu.Item>
          <Menu.Sub {...instant}>
            <Menu.Sub.Target>
              <Menu.Sub.Item>Share</Menu.Sub.Item>
            </Menu.Sub.Target>
            <Menu.Sub.Dropdown>
              <Menu.Item>Copy link</Menu.Item>
            </Menu.Sub.Dropdown>
          </Menu.Sub>
        </Menu.Dropdown>
      </Menu>,
      { appearance },
    );
    await userEvent.click(page.getByRole("button", { name: "Actions" }));
    const search = page.getByRole("searchbox", { name: "Search actions" });
    await expect.element(search).toHaveFocus();
    const item = (name: string) => named("[role=menuitem]", name);
    const filled = () => all("[role=menuitem]").filter((node) => fill(node) !== "rgba(0, 0, 0, 0)");
    expect(await hovered(item("Edit notes"))).toBe(token("--aq-surface-hover"));
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
    expect(item("Edit notes").matches(":hover")).toBe(true);
    expect(filled()).toEqual([item("Share")]);
    // The pointer takes over once it moves.
    await hover(item("Archive"));
    expect(filled()).toEqual([item("Archive")]);
    // Items of an open submenu still answer the pointer while the item that opened it stays marked.
    await userEvent.keyboard("{ArrowUp}{Enter}");
    await expect.poll(() => document.activeElement?.textContent).toBe("Copy link");
    expect(await hovered(item("Copy link"))).toBe(token("--aq-surface-hover"));
    expect(filled()).toEqual([item("Share"), item("Copy link")]);
  });

  test(`${appearance} subtle button hovers no louder than a light one at rest`, async () => {
    await parkPointer();
    await render(
      <>
        <Button variant="subtle" data-testid="subtle">
          Details
        </Button>
        <Button variant="light" data-testid="light">
          Share
        </Button>
      </>,
      { appearance },
    );
    const rest = fill(one("light"));
    await hover(one("subtle"));
    await expect.poll(() => fill(one("subtle"))).toBe(rest);
    await hover(one("light"));
    await expect.poll(() => fill(one("light"))).toBe(token("--aq-accent-subtle-hover"));
  });
}
