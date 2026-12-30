import { Button, CopyButton, Group, TextInput } from "@aquarelle-ui/react";
import { CheckIcon, CopyIcon } from "@phosphor-icons/react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./copy-button";

export default {
  title: "Components/Actions/CopyButton",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "CopyButton",
      Example,
      description: "Copy a short value and show the clipboard result.",
      guidance:
        'Call `copy` in the activation handler. In a line of text, use a subtle ActionIcon with `size="xs"` and `className="aq-flush"`, which adds no height. Beside a field, use a Button of the same size. Keep a selectable version of the value on the page for browsers that refuse the clipboard.',
      related: ["ActionIcon", "Button", "CodeBlock"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("CopyButton", Example, defaults, []) } satisfies StoryObj;
export const BesideField = {
  ...story(
    "CopyButton",
    (props: Partial<Parameters<typeof CopyButton>[0]>) => {
      const value = props.value ?? "https://example.com/stations/nw-034";
      return (
        <Group gap="xs" align="flex-end" wrap="nowrap" maw={440}>
          <TextInput label="Link to this station" value={value} readOnly dir="ltr" flex={1} miw={0} />
          <CopyButton timeout={1500} {...props} value={value}>
            {({ copy, copied }) => (
              <Button
                variant="default"
                // The label changes, but the field keeps its width.
                miw="6.5rem"
                leftSection={
                  copied ? (
                    <CheckIcon weight="bold" size={16} aria-hidden />
                  ) : (
                    <CopyIcon weight="bold" size={16} aria-hidden />
                  )
                }
                onClick={copy}
              >
                {copied ? "Copied" : "Copy"}
              </Button>
            )}
          </CopyButton>
        </Group>
      );
    },
    { value: "https://example.com/stations/nw-034", timeout: 1500 },
    [],
  ),
} satisfies StoryObj;
