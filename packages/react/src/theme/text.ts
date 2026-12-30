import type { List, Text, UnstyledButton } from "@mantine/core";

// Plain interface text is as large as a label or a button. The base of the page has the same size in styles/text.css.
const size = { defaultProps: { size: "sm" } } as const;

export function text() {
  return {
    Text: size satisfies Parameters<typeof Text.extend>[0],
    List: size satisfies Parameters<typeof List.extend>[0],
    // Every other button of Mantine is made of this one, and names itself in the class that it passes on.
    UnstyledButton: {
      classNames: (_, { className }) => ({ root: className?.includes("mantine-") ? "" : "aq-plain-button" }),
    } satisfies Parameters<typeof UnstyledButton.extend>[0],
  };
}
