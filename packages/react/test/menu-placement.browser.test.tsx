import { expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { Button, HoverCard, Menu, Popover, type MenuProps } from "../src/index.js";
import { render } from "./render.js";

// Real pointer moves are slow in Firefox on a busy machine.
vi.setConfig({ testTimeout: 20000 });
const button = (name: string) => page.getByRole("button", { name });
const item = (name: string) => page.getByRole("menuitem", { name });
const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
const shown = (name: string) => !!(item(name).query() as HTMLElement | null)?.checkVisibility();

function Actions(props: Partial<MenuProps>) {
  return (
    <div style={{ display: "grid", justifyItems: "center" }}>
      <Menu {...props}>
        <Menu.Target>
          <Button>More</Button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item>Edit</Menu.Item>
        </Menu.Dropdown>
      </Menu>
    </div>
  );
}
for (const direction of ["ltr", "rtl"] as const)
  test(`a menu starts at the same edge as its button in ${direction}`, async () => {
    document.documentElement.dir = direction;
    onTestFinished(() => document.documentElement.removeAttribute("dir"));
    await render(<Actions />, { direction });
    await userEvent.click(button("More"));
    await expect.poll(() => shown("Edit")).toBe(true);
    const edge = (rect: DOMRect) => (direction === "ltr" ? rect.left : rect.right);
    await expect.poll(() => Math.abs(edge(box("[role=menu]")) - edge(box("[aria-haspopup=menu]")))).toBeLessThan(1);
    expect(box("[role=menu]").width).toBeGreaterThanOrEqual(176);
  });
test("the caller can still center a menu", async () => {
  await render(<Actions position="bottom" />);
  await userEvent.click(button("More"));
  await expect.poll(() => shown("Edit")).toBe(true);
  const center = (rect: DOMRect) => rect.left + rect.width / 2;
  await expect.poll(() => Math.abs(center(box("[role=menu]")) - center(box("[aria-haspopup=menu]")))).toBeLessThan(1);
});
test("other panels keep the width of their content", async () => {
  await render(
    <>
      <Popover defaultOpened>
        <Popover.Target>
          <button>Unit</button>
        </Popover.Target>
        <Popover.Dropdown>m</Popover.Dropdown>
      </Popover>
      <HoverCard defaultOpened>
        <HoverCard.Target>
          <button>Datum</button>
        </HoverCard.Target>
        <HoverCard.Dropdown>MSL</HoverCard.Dropdown>
      </HoverCard>
    </>,
  );
  const panels = () => Array.from(document.querySelectorAll("[role=dialog]"), (node) => node.clientWidth);
  await expect.poll(panels).toHaveLength(2);
  for (const width of panels()) expect(width).toBeLessThan(120);
});

function Folders() {
  return (
    <Menu>
      <Menu.Target>
        <Button>More</Button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Sub>
          <Menu.Sub.Target>
            <Menu.Sub.Item>Move to folder</Menu.Sub.Item>
          </Menu.Sub.Target>
          <Menu.Sub.Dropdown>
            {[1, 2, 3, 4, 5, 6].map((number) => (
              <Menu.Item key={number}>Folder {number}</Menu.Item>
            ))}
          </Menu.Sub.Dropdown>
        </Menu.Sub>
        <Menu.Sub>
          <Menu.Sub.Target>
            <Menu.Sub.Item>Share with</Menu.Sub.Item>
          </Menu.Sub.Target>
          <Menu.Sub.Dropdown>
            <Menu.Item>Reviewers</Menu.Item>
          </Menu.Sub.Dropdown>
        </Menu.Sub>
        <Menu.Item>Archive</Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
const center = (name: string) => {
  const rect = (name === "More" ? button(name) : item(name)).element().getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
};
const lineage = (node: Element | null) => {
  const nodes: Element[] = [];
  for (let at = node; at; at = at.parentElement) nodes.push(at);
  return nodes;
};
/**
 * Cross the page in a straight line, a step every 16ms. Mantine watches the speed, which a remote pointer cannot keep on
 * a busy machine. Like a real one, this pointer only reaches elements that accept it.
 */
async function glide(from: { x: number; y: number }, to: { x: number; y: number }, steps: number) {
  let over = document.elementFromPoint(from.x, from.y);
  for (let i = 1; i <= steps; i++) {
    await new Promise((next) => setTimeout(next, 16));
    const at = (a: number, b: number) => a + ((b - a) * i) / steps;
    const point = { clientX: at(from.x, to.x), clientY: at(from.y, to.y) };
    const next = document.elementFromPoint(point.clientX, point.clientY);
    const [left, entered] = [lineage(over), lineage(next)];
    if (next !== over) {
      over?.dispatchEvent(new MouseEvent("mouseout", { bubbles: true, relatedTarget: next, ...point }));
      for (const node of left.filter((el) => !entered.includes(el)))
        node.dispatchEvent(new MouseEvent("mouseleave", { relatedTarget: next, ...point }));
      next?.dispatchEvent(new MouseEvent("mouseover", { bubbles: true, relatedTarget: over, ...point }));
      for (const node of entered.filter((el) => !left.includes(el)).toReversed())
        node.dispatchEvent(new MouseEvent("mouseenter", { relatedTarget: over, ...point }));
      over = next;
    }
    next?.dispatchEvent(new MouseEvent("mousemove", { bubbles: true, ...point }));
  }
}
async function openFolders() {
  await render(<Folders />);
  await userEvent.click(button("More"));
  await expect.poll(() => shown("Archive")).toBe(true);
  // The real pointer stays on the button, or it would hover an item each time the layout changes below it.
  await glide(center("More"), center("Move to folder"), 4);
  await expect.poll(() => shown("Folder 6")).toBe(true);
}
for (const steps of [6, 15, 30])
  test(`a submenu stays open on the way to its last item in ${steps} steps`, async () => {
    await openFolders();
    await glide(center("Move to folder"), center("Folder 6"), steps);
    expect(shown("Folder 6")).toBe(true);
    expect(shown("Reviewers")).toBe(false);
  });
test("moving straight down switches to the next submenu and reaches the items below", async () => {
  await openFolders();
  await glide(center("Move to folder"), center("Share with"), 6);
  await expect.poll(() => shown("Reviewers")).toBe(true);
  expect(shown("Folder 6")).toBe(false);
  const archive = center("Archive");
  await glide(center("Share with"), archive, 6);
  await expect.poll(() => shown("Reviewers")).toBe(false);
  expect(item("Archive").element().contains(document.elementFromPoint(archive.x, archive.y))).toBe(true);
});
test("two menus fit beside or over each other on a narrow screen", async () => {
  const { innerWidth, innerHeight } = window;
  onTestFinished(() => page.viewport(innerWidth, innerHeight));
  await page.viewport(320, 700);
  await openFolders();
  for (const menu of document.querySelectorAll("[role=menu]")) {
    const rect = menu.getBoundingClientRect();
    expect(rect.left).toBeGreaterThanOrEqual(0);
    expect(rect.right).toBeLessThanOrEqual(320);
  }
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
});
