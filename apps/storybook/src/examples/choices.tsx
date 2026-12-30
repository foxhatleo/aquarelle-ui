import { Autocomplete, Chip, Group, InputWrapper, MultiSelect, Select, Stack, TagsInput } from "@aquarelle-ui/react";
import { useId } from "react";

const sites = ["East Pier", "South Inlet", "North Jetty", "Long Beach"];
export function Choices() {
  const id = useId();
  return (
    <Stack>
      <Select
        label="Starting point"
        data={sites}
        defaultValue="East Pier"
        searchable
        nothingFoundMessage="No matching station"
      />
      <MultiSelect label="Stops" data={sites} defaultValue={sites.slice(1, 3)} />
      <Autocomplete
        label="Last sighting"
        placeholder="Type a station"
        description="Pick a suggestion or enter another location."
        data={sites}
      />
      <TagsInput label="Species" description="Press Enter after each name." defaultValue={["Kelp"]} />
      <InputWrapper id={id} labelElement="div" label="Habitat">
        <Chip.Group multiple defaultValue={["rock"]}>
          <Group
            gap="xs"
            // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- A legend would not line up with the labels of fields.
            role="group"
            aria-labelledby={id + "-label"}
          >
            <Chip value="rock">Rock</Chip>
            <Chip value="sand">Sand</Chip>
          </Group>
        </Chip.Group>
      </InputWrapper>
    </Stack>
  );
}
