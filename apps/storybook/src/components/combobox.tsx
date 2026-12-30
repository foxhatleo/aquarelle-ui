import { Combobox, type ComboboxProps, Group, Input, InputWrapper, useCombobox } from "@aquarelle-ui/react";
import { useState } from "react";

const stations = [
  { name: "North Jetty", depth: "16 cm" },
  { name: "East Pier", depth: "9 cm" },
  { name: "South Bank", depth: "12 cm" },
];
export const defaults = { size: "sm" } as const;
export function Example({ onOptionSubmit, ...props }: ComboboxProps = {}) {
  const [station, setStation] = useState("");
  const [query, setQuery] = useState("");
  const [highlighted, setHighlighted] = useState(false);
  const combobox = useCombobox({
    onDropdownOpen: () => combobox.focusSearchInput(),
    onDropdownClose: () => filter(""),
  });
  function filter(text: string) {
    setQuery(text);
    // Enter chooses by position. Clear the highlight, or it would pick whichever option moved there.
    combobox.resetSelectedOption();
    setHighlighted(false);
  }
  const matches = stations.filter(({ name }) => name.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <Combobox
      {...props}
      store={combobox}
      returnFocus
      onOptionSubmit={(value, option) => {
        setStation(value);
        combobox.closeDropdown();
        onOptionSubmit?.(value, option);
      }}
    >
      {/* Keep the dropdown outside InputWrapper. The search inside would otherwise take the ID of the button. */}
      <InputWrapper label="Station">
        <Combobox.Target targetType="button">
          <Input
            component="button"
            type="button"
            pointer
            rightSection={<Combobox.Chevron />}
            onClick={() => combobox.toggleDropdown()}
          >
            {station ? <bdi>{station}</bdi> : <Input.Placeholder>Choose a station</Input.Placeholder>}
          </Input>
        </Combobox.Target>
      </InputWrapper>
      <Combobox.Dropdown>
        <Combobox.Search
          aria-label="Find a station"
          placeholder="Find a station"
          value={query}
          onChange={(event) => filter(event.currentTarget.value)}
          // Mantine keeps naming the earlier option here, so name none until an arrow key highlights another.
          aria-activedescendant={highlighted ? undefined : ""}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") setHighlighted(true);
            if (event.key !== "Tab") return;
            // Continue from the button, because the list sits at the end of the page.
            combobox.targetRef.current?.focus();
            combobox.closeDropdown();
          }}
        />
        <Combobox.Options aria-label="Stations">
          {matches.map(({ name, depth }) => (
            <Combobox.Option key={name} value={name} active={name === station} aria-selected={name === station}>
              <Group justify="space-between" gap="sm">
                <bdi>{name}</bdi>
                <bdi>{depth}</bdi>
              </Group>
            </Combobox.Option>
          ))}
          {!matches.length && <Combobox.Empty>No matching station</Combobox.Empty>}
        </Combobox.Options>
      </Combobox.Dropdown>
    </Combobox>
  );
}
