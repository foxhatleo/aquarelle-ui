import { useState } from "react";
import { expect, test, vi } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import {
  Button,
  Combobox,
  Image,
  Input,
  InputWrapper,
  Modal,
  Portal,
  Select,
  TextInput,
  useCombobox,
  type ComboboxProps,
  type ComboboxStore,
  type UseComboboxOptions,
} from "../src/index.js";
import { render } from "./render.js";

const stations = ["North Jetty", "East Pier", "South Bank"];
interface Props extends Pick<UseComboboxOptions, "onOpenedChange">, Pick<ComboboxProps, "onOptionSubmit"> {
  defaultOpened?: boolean;
}
function Picker({ onOptionSubmit, ...options }: Props) {
  const [station, setStation] = useState("");
  const [query, setQuery] = useState("");
  const [arrow, setArrow] = useState(false);
  const combobox: ComboboxStore = useCombobox({
    ...options,
    onDropdownOpen: () => combobox.focusSearchInput(),
    onDropdownClose: () => filter(""),
  });
  function filter(text: string) {
    setQuery(text);
    combobox.resetSelectedOption();
    setArrow(false);
  }
  const matches = stations.filter((name) => name.toLowerCase().includes(query.toLowerCase()));
  return (
    <Combobox
      store={combobox}
      returnFocus
      onOptionSubmit={(value, props) => {
        setStation(value);
        combobox.closeDropdown();
        onOptionSubmit?.(value, props);
      }}
    >
      <InputWrapper label="Station">
        <Combobox.Target targetType="button">
          <Input
            component="button"
            type="button"
            rightSection={<Combobox.Chevron data-testid="chevron" />}
            onClick={() => combobox.toggleDropdown()}
          >
            {station || "Choose a station"}
          </Input>
        </Combobox.Target>
      </InputWrapper>
      <Combobox.Dropdown data-testid="panel">
        <Combobox.Header>On the map</Combobox.Header>
        <Combobox.Search
          aria-label="Find a station"
          value={query}
          onChange={(event) => filter(event.currentTarget.value)}
          aria-activedescendant={arrow ? undefined : ""}
          onKeyDown={(event) => setArrow((before) => before || /^Arrow(Up|Down)$/.test(event.key))}
        />
        <Combobox.Options aria-label="Stations">
          <Combobox.Group label="Shore">
            {matches.map((name) => (
              <Combobox.Option key={name} value={name}>
                {name}
              </Combobox.Option>
            ))}
          </Combobox.Group>
          {!matches.length && <Combobox.Empty>No matching station</Combobox.Empty>}
        </Combobox.Options>
        <Combobox.Footer>Read daily</Combobox.Footer>
      </Combobox.Dropdown>
    </Combobox>
  );
}
const target = page.getByRole("combobox", { name: "Station", exact: true });
const search = page.getByRole("combobox", { name: "Find a station" });
const list = page.getByRole("listbox", { name: "Stations" });
const highlighted = () =>
  Array.from(document.querySelectorAll("[data-combobox-selected]"), (option) => option.textContent);

test("the target and the search are comboboxes that report the open list", async () => {
  await render(<Picker />);
  await expect.element(target).toHaveAttribute("aria-expanded", "false");
  expect(await commands.audit()).toEqual([]);
  await userEvent.click(target);
  await expect.element(search).toHaveFocus();
  await expect.element(target).toHaveAttribute("aria-expanded", "true");
  await expect.element(search).toHaveAttribute("aria-expanded", "true");
  await expect.element(search).toHaveAttribute("aria-controls", list.element().id);
  await userEvent.keyboard("{ArrowDown}");
  const active = search.element().getAttribute("aria-activedescendant");
  expect(document.getElementById(active ?? "")?.textContent).toBe("North Jetty");
  expect(await commands.audit()).toEqual([]);
});

test("a field that only receives the keys is a combobox that reports the open list", async () => {
  function Field() {
    const combobox = useCombobox();
    return (
      <Combobox store={combobox}>
        <Combobox.DropdownTarget>
          <div>
            <Combobox.EventsTarget>
              <Input aria-label="Station" onClick={() => combobox.openDropdown()} />
            </Combobox.EventsTarget>
          </div>
        </Combobox.DropdownTarget>
        <Combobox.Dropdown>
          <Combobox.Options aria-label="Stations">
            <Combobox.Option value="north">North Jetty</Combobox.Option>
          </Combobox.Options>
        </Combobox.Dropdown>
      </Combobox>
    );
  }
  await render(<Field />);
  await expect.element(target).toHaveAttribute("aria-expanded", "false");
  await userEvent.click(target);
  await expect.element(target).toHaveAttribute("aria-expanded", "true");
  await expect.element(target).toHaveAttribute("aria-controls", list.element().id);
});

test("a loading button does not open its list", async () => {
  function Loading() {
    const combobox = useCombobox();
    return (
      <Combobox store={combobox}>
        <Combobox.Target targetType="button">
          <Button aria-label="Station" loading onClick={() => combobox.toggleDropdown()}>
            Choose a station
          </Button>
        </Combobox.Target>
        <Combobox.Dropdown>
          <Combobox.Options aria-label="Stations">
            <Combobox.Option value="north">North Jetty</Combobox.Option>
          </Combobox.Options>
        </Combobox.Dropdown>
      </Combobox>
    );
  }
  await render(<Loading />);
  (target.element() as HTMLElement).focus();
  for (const key of ["{Enter}", " ", "{ArrowDown}"]) {
    await userEvent.keyboard(key);
    await expect.element(target).toHaveAttribute("aria-expanded", "false");
  }
  await expect.element(target).toHaveFocus();
});

test("filtering clears the highlight, so Enter only chooses what the reader highlighted since", async () => {
  const submit = vi.fn();
  await render(<Picker onOptionSubmit={submit} />);
  await userEvent.click(target);
  await expect.element(search).toHaveFocus();
  await userEvent.keyboard("{ArrowDown}{ArrowDown}");
  expect(highlighted()).toEqual(["East Pier"]);
  await userEvent.keyboard("bank");
  await expect.element(page.getByRole("option", { name: "North Jetty" })).not.toBeInTheDocument();
  expect(highlighted()).toEqual([]);
  await expect.element(search).toHaveAttribute("aria-activedescendant", "");
  await userEvent.keyboard("{Enter}");
  expect(submit).not.toHaveBeenCalled();
  await userEvent.keyboard("{ArrowDown}");
  const bank = page.getByRole("option", { name: "South Bank" });
  await expect.element(search).toHaveAttribute("aria-activedescendant", bank.element().id);
  await userEvent.keyboard("{Enter}");
  expect(submit.mock.calls.map(([value]) => value)).toEqual(["South Bank"]);
  await expect.element(target).toHaveFocus();
  await expect.element(target).toHaveTextContent("South Bank");

  // A second visit starts with every option and can reach the search again.
  await userEvent.keyboard("{Enter}");
  await expect.element(search).toHaveFocus();
  await expect.element(search).toHaveValue("");
  await userEvent.keyboard("nowhere{Enter}");
  await expect.element(page.getByRole("option", { name: "No matching station" })).toBeVisible();
  expect(submit).toHaveBeenCalledOnce();
  expect(await commands.audit()).toEqual([]);
});

test("Escape closes only the list inside a dialog and returns focus to its target", async () => {
  const change = vi.fn();
  await render(
    <Modal title="Edit reading" defaultOpened>
      <TextInput label="Depth" />
      <Picker onOpenedChange={change} />
    </Modal>,
  );
  const dialog = page.getByRole("dialog", { name: "Edit reading" });
  await userEvent.click(target);
  await expect.element(search).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect.element(target).toHaveFocus();
  await expect.element(list).not.toBeInTheDocument();
  await expect.element(dialog).toBeVisible();
  expect(change.mock.calls).toEqual([[true], [false]]);

  // Leaving for another field keeps the reader there.
  await userEvent.click(target);
  await expect.element(search).toHaveFocus();
  const depth = page.getByLabelText("Depth");
  await userEvent.click(depth);
  await expect.element(list).not.toBeInTheDocument();
  await expect.element(depth).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect.element(dialog).not.toBeInTheDocument();
});

for (const appearance of ["light", "dark"] as const)
  test(`its parts match Select and use the palette in ${appearance}`, async () => {
    await render(
      <>
        <Picker defaultOpened />
        <Select
          aria-label="Tide"
          data={["High", "Low"]}
          defaultDropdownOpened
          comboboxProps={{ position: "right", width: 90 }}
        />
      </>,
      { appearance, onAppearanceChange: () => {} },
    );
    const probe = document.body.appendChild(document.createElement("i"));
    const token = (name: string) => {
      probe.style.color = `var(--aq-${name})`;
      return getComputedStyle(probe).color;
    };
    const style = (element: Element | null | undefined) => getComputedStyle(element!);
    const panel = page.getByTestId("panel").element();
    const other = page.getByRole("option", { name: "High" }).element().closest(".aq-options-panel");
    for (const property of ["backgroundColor", "color", "borderTopColor", "boxShadow", "borderRadius"] as const)
      expect(style(panel)[property]).toBe(style(other)[property]);
    await userEvent.click(search);
    await userEvent.keyboard("{ArrowDown}");
    const option = style(page.getByRole("option", { name: "North Jetty" }).element());
    expect([option.backgroundColor, option.color]).toEqual([token("accent-subtle"), token("on-accent-subtle")]);
    expect(style(page.getByText("Shore").element()).color).toBe(token("text-muted"));
    expect(style(page.getByTestId("chevron").element()).color).toBe(token("text-muted"));
    expect(style(page.getByText("On the map").element()).borderBottomColor).toBe(token("border"));
    expect(style(page.getByText("Read daily").element()).borderTopColor).toBe(token("border"));
    // The search fills the panel's edge, so its ring has to stay inside.
    expect(style(search.element()).outlineColor).toBe(token("focus"));
    expect(Number.parseFloat(style(search.element()).outlineOffset)).toBeLessThan(0);
    await userEvent.keyboard("nowhere");
    expect(style(page.getByText("No matching station").element()).color).toBe(token("text-muted"));
    probe.remove();
  });

test("Image falls back and Portal renders at the end of the page", async () => {
  const pixel = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
  const { container } = await render(
    <>
      <Image src="data:image/png;base64,broken" fallbackSrc={pixel} alt="North Jetty at dawn" w={80} />
      <Portal>
        <p>Outside</p>
      </Portal>
    </>,
  );
  await expect.element(page.getByRole("img", { name: "North Jetty at dawn" })).toHaveAttribute("src", pixel);
  await expect.element(page.getByText("Outside")).toBeVisible();
  expect(container.textContent).not.toContain("Outside");
});
