import type { Grid, Paper, SimpleGrid, Stack } from "@mantine/core";

const gap = { defaultProps: { gap: "sm" } } as const;

export function layout() {
  return {
    // A gap has to stay below the padding of the box around it, or its parts look unrelated.
    Stack: gap satisfies Parameters<typeof Stack.extend>[0],
    Grid: gap satisfies Parameters<typeof Grid.extend>[0],
    SimpleGrid: { defaultProps: { spacing: "sm" } } satisfies Parameters<typeof SimpleGrid.extend>[0],
    // A Card and a dialog pass through here too, and name themselves in the class that they pass on, such as
    // mantine-Card-root. The helper classes of Mantine, such as mantine-active, start with a small letter.
    Paper: {
      classNames: (_, { className }) => ({ root: /\bmantine-[A-Z]/.test(className ?? "") ? "" : "aq-paper" }),
    } satisfies Parameters<typeof Paper.extend>[0],
  };
}
