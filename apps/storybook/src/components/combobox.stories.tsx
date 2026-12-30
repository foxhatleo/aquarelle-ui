import { Button, Combobox, Input, Modal, useCombobox } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useState } from "react";

import { closeListOnly, filterStations, noStation } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./combobox";

export default {
  title: "Components/Inputs/Combobox",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Combobox",
      Example,
      description: "Build a picker whose options hold custom content.",
      guidance:
        "Set `returnFocus` and close the list after a choice. After each filter, clear the highlighted option so that Enter cannot choose one the reader no longer sees.",
      accessibility:
        "Name the target, the search and the list. Give the search an empty `aria-activedescendant` until an arrow key highlights another option, because Mantine keeps naming the earlier one.",
      alternatives: {
        Select: "plain labels are enough",
        AsyncChoice: "your server searches for the options",
        Autocomplete: "people may enter a value that is not in the list",
      },
      related: ["Select", "Autocomplete", "Input"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Combobox", Example, defaults, ["onOptionSubmit"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: filterStations };
export const NoResults = { ...Playground, play: noStation };
export const InsideModal = {
  ...story(
    "Combobox",
    (props: Parameters<typeof Example>[0]) => (
      <Modal title="Edit reading" renderTrigger={(trigger) => <Button {...trigger}>Edit reading</Button>}>
        <Example {...props} />
      </Modal>
    ),
    defaults,
    [],
  ),
  play: closeListOnly,
};

type Slot = "Target" | "Dropdown" | "Header" | "Search" | "Options" | "Group" | "Option" | "Empty" | "Footer";
/** Every part of an open picker. A story edits the props of one of them. */
function Parts({ slot, ...props }: { slot: Slot } & Record<string, unknown>) {
  const [opened, setOpened] = useState(false);
  const combobox = useCombobox({ opened, onOpenedChange: setOpened });
  // Open once the list has an ID, so that the search can refer to it.
  useEffect(() => {
    const frame = requestAnimationFrame(() => setOpened(slot !== "Target"));
    return () => cancelAnimationFrame(frame);
  }, [slot]);
  const given = (name: Slot) => (name === slot ? props : {});
  return (
    <Combobox store={combobox} position="bottom-start" returnFocus onOptionSubmit={() => combobox.closeDropdown()}>
      <Combobox.Target targetType="button" {...given("Target")}>
        <Button aria-label="Choose a station" variant="default" onClick={() => combobox.toggleDropdown()}>
          Choose a station
        </Button>
      </Combobox.Target>
      <Combobox.Dropdown miw={200} {...given("Dropdown")}>
        {slot === "Header" && <Combobox.Header {...props} />}
        {slot === "Search" && <Combobox.Search {...props} />}
        <Combobox.Options aria-label="Stations" {...given("Options")}>
          {slot === "Empty" ? (
            <Combobox.Empty {...props} />
          ) : (
            <Combobox.Group label="Shore" {...given("Group")}>
              <Combobox.Option value="north" {...given("Option")}>
                North Jetty
              </Combobox.Option>
              <Combobox.Option value="east">East Pier</Combobox.Option>
            </Combobox.Group>
          )}
        </Combobox.Options>
        {slot === "Footer" && <Combobox.Footer {...props} />}
      </Combobox.Dropdown>
    </Combobox>
  );
}
const part = (slot: Slot, initial: Record<string, unknown> = {}) =>
  story("Combobox." + slot, (props: Record<string, unknown>) => <Parts {...props} slot={slot} />, initial, []);
export const ComboboxTarget = { ...part("Target"), name: "Combobox.Target", tags: ["!dev"] };
export const ComboboxDropdown = { ...part("Dropdown"), name: "Combobox.Dropdown", tags: ["!dev"] };
export const ComboboxHeader = {
  ...part("Header", { children: "On the map" }),
  name: "Combobox.Header",
  tags: ["!dev"],
};
export const ComboboxSearch = {
  ...part("Search", { "aria-label": "Find a station", placeholder: "Find a station" }),
  name: "Combobox.Search",
  tags: ["!dev"],
};
export const ComboboxOptions = { ...part("Options"), name: "Combobox.Options", tags: ["!dev"] };
export const ComboboxGroup = { ...part("Group", { label: "Shore" }), name: "Combobox.Group", tags: ["!dev"] };
export const ComboboxOption = { ...part("Option", { value: "north" }), name: "Combobox.Option", tags: ["!dev"] };
export const ComboboxEmpty = {
  ...part("Empty", { children: "No matching station" }),
  name: "Combobox.Empty",
  tags: ["!dev"],
};
export const ComboboxFooter = {
  ...part("Footer", { children: "Read daily" }),
  name: "Combobox.Footer",
  tags: ["!dev"],
};

type FieldSlot = "DropdownTarget" | "EventsTarget" | "ClearButton" | "Chevron" | "HiddenInput";
/** A text field that suggests values. The list opens beside the whole field while keys act on its input. */
function FieldParts({ slot, ...props }: { slot: FieldSlot } & Record<string, unknown>) {
  const [station, setStation] = useState("North Jetty");
  const combobox = useCombobox();
  const given = (name: FieldSlot) => (name === slot ? props : {});
  const clearable = slot === "ClearButton" && station;
  return (
    <Combobox
      store={combobox}
      onOptionSubmit={(value) => {
        setStation(value);
        combobox.closeDropdown();
      }}
    >
      <Combobox.DropdownTarget {...given("DropdownTarget")}>
        <div>
          <Combobox.EventsTarget {...given("EventsTarget")}>
            <Input
              aria-label="Station"
              value={station}
              onChange={(event) => setStation(event.currentTarget.value)}
              onClick={() => combobox.openDropdown()}
              onBlur={() => combobox.closeDropdown()}
              rightSectionPointerEvents={clearable ? "all" : "none"}
              rightSection={
                clearable ? (
                  <Combobox.ClearButton {...props} onClear={() => setStation("")} />
                ) : (
                  <Combobox.Chevron {...given("Chevron")} />
                )
              }
            />
          </Combobox.EventsTarget>
        </div>
      </Combobox.DropdownTarget>
      <Combobox.HiddenInput name="station" {...given("HiddenInput")} value={station} />
      <Combobox.Dropdown>
        <Combobox.Options aria-label="Stations">
          <Combobox.Option value="North Jetty">North Jetty</Combobox.Option>
          <Combobox.Option value="East Pier">East Pier</Combobox.Option>
        </Combobox.Options>
      </Combobox.Dropdown>
    </Combobox>
  );
}
const fieldPart = (slot: FieldSlot, initial: Record<string, unknown> = {}) =>
  story("Combobox." + slot, (props: Record<string, unknown>) => <FieldParts {...props} slot={slot} />, initial, []);
export const ComboboxDropdownTarget = {
  ...fieldPart("DropdownTarget"),
  name: "Combobox.DropdownTarget",
  tags: ["!dev"],
};
export const ComboboxEventsTarget = { ...fieldPart("EventsTarget"), name: "Combobox.EventsTarget", tags: ["!dev"] };
export const ComboboxClearButton = { ...fieldPart("ClearButton"), name: "Combobox.ClearButton", tags: ["!dev"] };
export const ComboboxChevron = { ...fieldPart("Chevron", { size: "sm" }), name: "Combobox.Chevron", tags: ["!dev"] };
export const ComboboxHiddenInput = {
  ...fieldPart("HiddenInput", { name: "station" }),
  name: "Combobox.HiddenInput",
  tags: ["!dev"],
};
