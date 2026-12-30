import { Input, InputLabel as Label, InputWrapper as Wrapper } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useId, useState } from "react";

import { typeField } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./input";

export default {
  title: "Components/Inputs/Input",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Input",
      Example,
      description: "Build a custom field from the frame, label, help and error that every other field uses.",
      guidance:
        "Put a custom control in `InputWrapper` to give it a label, help and an error. An `Input` inside takes its ID and description from the wrapper. Pass `error` to that `Input` too, so it is marked invalid.",
      accessibility:
        "Give any other control the wrapper's ID, and point `aria-describedby` at that ID followed by `-description` or `-error`.",
      alternatives: { TextInput: "people type ordinary text", NativeSelect: "people choose from a short list" },
      related: ["TextInput", "Fieldset", "NativeSelect"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Input", Example, defaults, ["onChange"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: typeField };
export const Disabled = { ...Playground, args: { ...Playground.args, disabled: true } };

function DepthField(props: Record<string, unknown>) {
  const [depth, setDepth] = useState(16);
  return (
    <Wrapper {...props}>
      <Input component="button" type="button" pointer onClick={() => setDepth((value) => (value + 4) % 24)}>
        <bdi>{depth} cm</bdi>
      </Input>
    </Wrapper>
  );
}
export const InputWrapper = {
  ...story(
    "InputWrapper",
    DepthField,
    { label: "Depth", description: <bdi>Select to step through the marks on the pole.</bdi> },
    [],
  ),
  name: "InputWrapper",
  tags: ["!dev"],
};
export const InputLabel = {
  ...story(
    "InputLabel",
    (props: Record<string, unknown>) => (
      <>
        <Label {...props} htmlFor="label-station" />
        <Input id="label-station" />
      </>
    ),
    { children: "Station" },
    [],
  ),
  name: "InputLabel",
  tags: ["!dev"],
};
const message = (Part: typeof Input.Description | typeof Input.Error | typeof Input.Success) =>
  function Message({ children, ...props }: { children?: string }) {
    const id = useId();
    return (
      <>
        <Input aria-label="Station" aria-describedby={id} withAria={false} />
        <Part {...props} id={id}>
          <bdi>{children}</bdi>
        </Part>
      </>
    );
  };
export const InputDescription = {
  ...story("Input.Description", message(Input.Description), { children: "Use the name on the marker." }, []),
  name: "Input.Description",
  tags: ["!dev"],
};
export const InputError = {
  ...story("Input.Error", message(Input.Error), { children: "Enter a station name." }, []),
  name: "Input.Error",
  tags: ["!dev"],
};
export const InputSuccess = {
  ...story("Input.Success", message(Input.Success), { children: "This station is on the map." }, []),
  name: "Input.Success",
  tags: ["!dev"],
};
export const InputPlaceholder = {
  ...story(
    "Input.Placeholder",
    (props: Record<string, unknown>) => (
      <Input component="button" type="button" pointer>
        <Input.Placeholder {...props} />
      </Input>
    ),
    { children: "Choose a station" },
    [],
  ),
  name: "Input.Placeholder",
  tags: ["!dev"],
};
function Clearable(props: Record<string, unknown>) {
  const [value, setValue] = useState("North Jetty");
  return (
    <Input
      aria-label="Station"
      value={value}
      onChange={(event) => setValue(event.currentTarget.value)}
      rightSectionPointerEvents="all"
      rightSection={value && <Input.ClearButton {...props} onClick={() => setValue("")} />}
    />
  );
}
export const InputClearButton = {
  ...story("Input.ClearButton", Clearable, { "aria-label": "Clear station" }, []),
  name: "Input.ClearButton",
  tags: ["!dev"],
};
