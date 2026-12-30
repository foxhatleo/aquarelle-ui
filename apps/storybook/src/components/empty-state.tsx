import { Button, EmptyState } from "@aquarelle-ui/react";

export const defaults = {
  title: "No observations yet",
  order: 2,
  children: "Add your first reading to begin the log.",
} as const;
export function Example(props: Partial<Parameters<typeof EmptyState>[0]> = {}) {
  return (
    <EmptyState {...defaults} action={<Button>Add reading</Button>} {...props}>
      <bdi>{props.children ?? defaults.children}</bdi>
    </EmptyState>
  );
}
