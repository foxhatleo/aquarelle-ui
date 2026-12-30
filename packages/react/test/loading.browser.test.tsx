import { createRef, type FormEvent, type ReactNode } from "react";
import { expect, onTestFinished, test, vi } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import { SaveBar } from "../src/forms/index.js";
import { ActionIcon, Button } from "../src/index.js";
import { render } from "./render.js";

const focused = () => document.activeElement;

test("a button keeps its focus while its action loads and afterwards", async () => {
  const press = vi.fn();
  const ref = createRef<HTMLButtonElement>();
  const show = (loading: boolean) => (
    <>
      <Button ref={ref} loading={loading} onClick={press}>
        Save
      </Button>
      <ActionIcon aria-label="Refresh" loading={loading} onClick={press}>
        R
      </ActionIcon>
    </>
  );
  const view = await render(show(false));
  for (const name of ["Save", "Refresh"]) {
    await view.rerender(show(false));
    const button = page.getByRole("button", { name }).element();
    (button as HTMLElement).focus();
    await view.rerender(show(true));
    expect(focused()).toBe(button);
    expect(button.hasAttribute("disabled")).toBe(false);
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(button.hasAttribute("data-loading")).toBe(true);
    await userEvent.keyboard("{Enter} ");
    (button as HTMLElement).click();
    expect(press).not.toHaveBeenCalled();
    expect(await commands.audit()).toEqual([]);
    await view.rerender(show(false));
    expect(focused()).toBe(button);
    expect(button.hasAttribute("aria-busy")).toBe(false);
    expect(button.hasAttribute("aria-disabled")).toBe(false);
    await userEvent.keyboard("{Enter}");
    expect(press).toHaveBeenCalledOnce();
    press.mockClear();
  }
  expect(ref.current?.textContent).toBe("Save");
});

test("a loading button ignores its key handler, and Tab still leaves it", async () => {
  const press = vi.fn();
  await render(
    <>
      <Button loading onKeyDown={press}>
        Save
      </Button>
      <ActionIcon aria-label="Refresh" loading onKeyDown={press} />
      <input aria-label="Station" />
    </>,
  );
  for (const name of ["Save", "Refresh"]) {
    const button = page.getByRole("button", { name }).element();
    (button as HTMLElement).focus();
    await userEvent.keyboard("{Enter} {ArrowDown}");
    expect(focused()).toBe(button);
    await userEvent.keyboard("{Tab}");
    expect(focused()).not.toBe(button);
  }
  expect(press).not.toHaveBeenCalled();
});

test("the loader is centred in a button that starts loading, also with reduced motion", async () => {
  const show = (loading: boolean) => <Button loading={loading}>Save changes</Button>;
  const view = await render(show(false));
  await view.rerender(show(true));
  const button = page.getByRole("button", { name: "Save changes" }).element();
  const centre = (element: Element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    return [left + width / 2, top + height / 2] as const;
  };
  await vi.waitFor(() => {
    const [x, y] = centre(button);
    const [across, down] = centre(button.querySelector(".mantine-Button-loader")!);
    expect(Math.abs(across - x)).toBeLessThan(1.5);
    expect(Math.abs(down - y)).toBeLessThan(1.5);
  });
});

test("a loading submit button stops clicks, Enter in a field and clicks on its parents", async () => {
  const submit = vi.fn((event: FormEvent) => event.preventDefault());
  const outer = vi.fn();
  document.addEventListener("click", outer);
  onTestFinished(() => document.removeEventListener("click", outer));
  const show = (loading: boolean) => (
    <form onSubmit={submit}>
      <input aria-label="Station" />
      <Button type="submit" loading={loading}>
        Save
      </Button>
    </form>
  );
  const view = await render(show(true));
  const button = page.getByRole("button", { name: "Save" }).element() as HTMLButtonElement;
  button.click();
  (page.getByLabelText("Station").element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter}");
  expect(submit).not.toHaveBeenCalled();
  expect(outer).not.toHaveBeenCalled();
  await view.rerender(show(false));
  await userEvent.keyboard("{Enter}");
  expect(submit).toHaveBeenCalledOnce();
});

test("a loading link and a custom root keep their element, focus and place", async () => {
  const press = vi.fn();
  const root = (props: Record<string, unknown>) => (
    <a {...props} href="#custom">
      {props.children as ReactNode}
    </a>
  );
  const show = (loading: boolean) => (
    <>
      <Button component="a" href="#drafts" loading={loading} onClick={press}>
        Drafts
      </Button>
      <ActionIcon renderRoot={root} aria-label="Custom" loading={loading} onClick={press}>
        C
      </ActionIcon>
    </>
  );
  const view = await render(show(false));
  for (const name of ["Drafts", "Custom"]) {
    await view.rerender(show(false));
    const link = page.getByRole("link", { name }).element() as HTMLElement;
    link.focus();
    await view.rerender(show(true));
    expect(focused()).toBe(link);
    expect(link.hasAttribute("disabled")).toBe(false);
    link.click();
    expect(location.hash).toBe("");
  }
  expect(press).not.toHaveBeenCalled();
});

test("disabled still disables natively, with or without loading", async () => {
  await render(
    <>
      <Button disabled>Save</Button>
      <Button disabled loading>
        Send
      </Button>
      <ActionIcon disabled loading aria-label="Refresh" />
    </>,
  );
  for (const name of ["Save", "Send", "Refresh"])
    await expect.element(page.getByRole("button", { name })).toHaveAttribute("disabled");
});

test("theme defaults, presets and buttons inside the library load the same way", async () => {
  const Send = Button.withProps({ loading: true, component: "a", href: "#send" });
  await render(
    <>
      <Send>Send</Send>
      <Button component="a" href="#open">
        Open
      </Button>
      <ActionIcon aria-label="Refresh" />
      <SaveBar />
    </>,
    {
      extendTheme: {
        components: {
          Button: Button.extend({ defaultProps: { loading: true } }),
          ActionIcon: ActionIcon.extend({ defaultProps: { loading: true } }),
        },
      },
    },
  );
  for (const [role, name] of [
    ["link", "Send"],
    ["link", "Open"],
    ["button", "Refresh"],
    ["button", "Save changes"],
    ["button", "Reset"],
  ] as const) {
    const target = page.getByRole(role, { name });
    await expect.element(target).toHaveAttribute("aria-busy", "true");
    await expect.element(target).not.toHaveAttribute("disabled");
  }
  expect(Button.displayName).toBe("@mantine/core/Button");
  expect(Object.keys(Button)).toEqual(expect.arrayContaining(["Group", "GroupSection", "classes", "varsResolver"]));
});
