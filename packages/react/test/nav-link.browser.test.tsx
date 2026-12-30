import { createRef, type ReactNode } from "react";
import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { NavLink } from "../src/index.js";
import { render } from "./render.js";

const nested = <NavLink href="#north" label="North coast" />;
/** Follow the native Tab order without relying on the WebKit setting that skips buttons. */
const reachable = (label: string) =>
  Array.from(document.querySelectorAll<HTMLElement>("a,button")).some(
    (node) => node.textContent === label && node.tabIndex >= 0 && (node.focus(), document.activeElement === node),
  );
const link = (props: { label: string }) => page.getByText(props.label, { exact: true });
const rotation = (node: Element) => {
  const { a, b } = new DOMMatrix(getComputedStyle(node).transform);
  return Math.round((Math.atan2(b, a) * 180) / Math.PI);
};

test("a parent without a destination opens from the keyboard, once per key press", async () => {
  const change = vi.fn();
  const click = vi.fn();
  await render(
    <nav aria-label="Survey">
      <NavLink label="Regions" onChange={change} onClick={click}>
        {nested}
      </NavLink>
    </nav>,
  );
  expect(reachable("Regions")).toBe(true);
  const parent = page.getByRole("button", { name: "Regions" });
  await expect.element(parent).toHaveAttribute("aria-expanded", "false");
  await userEvent.keyboard("{Enter}");
  await expect.element(parent).toHaveAttribute("aria-expanded", "true");
  await expect.element(page.getByRole("link", { name: "North coast" })).toBeVisible();
  await userEvent.keyboard(" ");
  await expect.element(parent).toHaveAttribute("aria-expanded", "false");
  await userEvent.keyboard(" ");
  await expect.element(parent).toHaveAttribute("aria-expanded", "true");
  expect(change.mock.calls).toEqual([[true], [false], [true]]);
  await userEvent.click(parent);
  await expect.element(parent).toHaveAttribute("aria-expanded", "false");
  expect(click).toHaveBeenCalledTimes(2);
});

for (const [name, props] of Object.entries({ button: {}, link: { href: "#regions" } }))
  for (const [key, held] of [
    ["Enter", "{Enter>4/}"],
    ["Space", "{ >4/}"],
  ] as const)
    test(`holding ${key} on a parent ${name} toggles it once`, async () => {
      const change = vi.fn();
      const repeats: boolean[] = [];
      await render(
        <div onKeyDownCapture={(event) => repeats.push(event.repeat)}>
          <NavLink label="Regions" onChange={change} {...props}>
            {nested}
          </NavLink>
        </div>,
      );
      const parent = page.getByRole(name as "button" | "link", { name: "Regions" });
      (parent.element() as HTMLElement).focus();
      await userEvent.keyboard(held);
      expect(repeats).toEqual([false, true, true, true]);
      expect(change.mock.calls).toEqual([[true]]);
      await expect.element(parent).toHaveAttribute("aria-expanded", "true");
    });

test("a disabled parent stays closed", async () => {
  const change = vi.fn();
  await render(
    <NavLink label="Regions" disabled onChange={change}>
      {nested}
    </NavLink>,
  );
  const parent = page.getByText("Regions").element().closest<HTMLElement>("a,button")!;
  parent.focus();
  await userEvent.keyboard("{Enter} ");
  parent.click();
  expect(change).not.toHaveBeenCalled();
  expect(parent).toHaveAttribute("aria-expanded", "false");
  expect(parent.matches(":disabled")).toBe(true);
});

test("a disabled parent with a destination stays closed too", async () => {
  const change = vi.fn();
  await render(
    <NavLink href="#regions" label="Regions" disabled onChange={change}>
      {nested}
    </NavLink>,
  );
  const parent = page.getByRole("link", { name: "Regions" });
  (parent.element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter} ");
  expect(change).not.toHaveBeenCalled();
  await expect.element(parent).toHaveAttribute("aria-expanded", "false");
});

test("a link, a parent with a destination and a chosen element keep their element", async () => {
  const refs = { link: createRef<HTMLAnchorElement>(), parent: createRef<HTMLAnchorElement>() };
  const group = createRef<HTMLButtonElement>();
  const chosen = createRef<HTMLDivElement>();
  const props = { children: nested };
  await render(
    <>
      <NavLink ref={refs.link} href="#log" label="Log" />
      <NavLink ref={refs.parent} href="#regions" label="Regions" {...props} />
      <NavLink ref={group} label="Group" {...props} />
      <NavLink ref={chosen} component="div" label="Chosen" {...props} />
      <NavLink label="Custom" {...props} renderRoot={(root) => <summary {...root} />} />
      {/* @ts-expect-error A parent without a destination renders a button. */}
      <NavLink ref={refs.link} label="Wrong ref" {...props} />
    </>,
  );
  const tags = ["Log", "Regions", "Group", "Chosen", "Custom"].map(
    (label) => link({ label }).element().closest("a,button,summary,div[aria-expanded]")?.tagName,
  );
  expect(tags).toEqual(["A", "A", "BUTTON", "DIV", "SUMMARY"]);
  expect(group.current?.type).toBe("button");
  expect(refs.parent.current?.hash).toBe("#regions");
});

test("a navigation preset keeps the keyboard behavior", async () => {
  const Section = NavLink.withProps({ noWrap: true });
  await render(<Section label="Regions">{nested}</Section>);
  await expect.element(page.getByRole("button", { name: "Regions" })).toBeVisible();
});

for (const direction of ["ltr", "rtl"] as const)
  test(`the arrow points along the reading direction and down when open in ${direction}`, async () => {
    const parent = (props: { opened: boolean; rightSection?: ReactNode }) => (
      <NavLink label="Regions" {...props}>
        {nested}
      </NavLink>
    );
    const { container, rerender } = await render(parent({ opened: false }), { direction });
    const angle = () => {
      const chevron = container.querySelector("[data-position=right] > svg")!;
      return rotation(chevron.parentElement!) + rotation(chevron);
    };
    await expect.poll(angle).toBe(direction === "rtl" ? 90 : -90);
    await rerender(parent({ opened: true }), { direction });
    await expect.poll(angle).toBe(0);
    await rerender(parent({ opened: true, rightSection: <b>+</b> }), { direction });
    await expect.poll(() => rotation(container.querySelector("[data-position=right]")!)).toBe(90);
  });

test("a parent looks the same as a link beside it", async () => {
  await render(
    <div dir="rtl" style={{ width: 240 }}>
      <NavLink href="#log" label="Log" />
      <NavLink label="Regions">{nested}</NavLink>
    </div>,
    { direction: "rtl" },
  );
  const style = (label: string) => {
    const node = link({ label }).element().closest("a,button")!;
    const { font, color, padding, textAlign } = getComputedStyle(node);
    const { width, height } = node.getBoundingClientRect();
    return { font, color, padding, textAlign, width, height };
  };
  expect(style("Regions")).toEqual(style("Log"));
});
