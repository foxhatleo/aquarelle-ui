import { ActionIcon, CopyButton, Group, Text, Tooltip, VisuallyHidden } from "@aquarelle-ui/react";
import { CheckIcon, CopyIcon } from "@phosphor-icons/react";

export const defaults = { value: "NW-034", timeout: 1500 };
export function Example(props: Partial<Parameters<typeof CopyButton>[0]> = {}) {
  return (
    <Group gap="xs">
      <Text component="bdi" className="aq-identifier">
        {props.value ?? defaults.value}
      </Text>
      <CopyButton {...defaults} {...props}>
        {({ copy, copied }) => (
          <>
            {/* A tap shows it too, because only the tooltip tells that the value was copied. */}
            <Tooltip
              offset={12}
              label={copied ? "Copied" : "Copy station ID"}
              events={{ hover: true, focus: true, touch: true }}
            >
              <ActionIcon className="aq-flush" variant="subtle" size="xs" aria-label="Copy station ID" onClick={copy}>
                {copied ? <CheckIcon weight="bold" /> : <CopyIcon weight="bold" />}
              </ActionIcon>
            </Tooltip>
            <VisuallyHidden aria-live="polite">{copied ? "Station ID copied" : ""}</VisuallyHidden>
          </>
        )}
      </CopyButton>
    </Group>
  );
}
